// Fun English 기록 서버 (Google AI Studio Build → Cloud Run 에 올리는 Node.js 서버)
//
// 하는 일: 게임 기록을 선생님 구글 시트 1개('기록' 탭)에 한 줄씩 쌓고, 교사 대시보드·게임이 읽어 가게 한다.
// 비밀값(코드에 적지 말고 AI Studio의 Settings → Secrets 에 넣는다):
//   GOOGLE_SERVICE_ACCOUNT_JSON  서비스 계정 키(JSON 파일 내용 전체)
//   SHEET_ID                     구글 시트 ID (시트 주소의 /d/ 와 /edit 사이)
//   TEACHER_CODE                 교사 코드 (대시보드에 들어갈 때 쓰는 비밀 코드)
// 선택 값:
//   RATE_LIMIT_PER_MIN           같은 IP의 분당 요청 수 제한 (기본 600, 학교는 IP 하나를 함께 씀)
//   PORT                         Cloud Run이 정해 준다 (없으면 3000)
//   MEMORY_STORE=1               시트 대신 메모리에 저장하는 시험 모드 (내 컴퓨터에서 확인할 때만)
//   (선생님 추가 단어 — 바꾸지 않아도 됨)
//   MAX_WORDS                    '단어' 탭에 둘 수 있는 줄 수 (기본 200)
//   MAX_WORDS_PER_SET            한 학기에 더하는 새 단어 수 (기본 30, 그림만 더하는 줄은 세지 않음)
//   WORD_SAVE_PER_MIN            같은 IP의 단어 저장·지우기 분당 횟수 (기본 20)
//   WORD_BODY_KB                 단어 API 요청 본문 크기 (기본 64, 단위 KB)
//
// API (모든 응답에 Access-Control-Allow-Origin: *)
//   POST /api/record                         본문: 기록 JSON 문자열 (Content-Type: text/plain)
//   GET  /api/records?code=교사코드           { ok:true, records:[...] } | { ok:false, error:'BAD_CODE' }
//   GET  /api/player?student=4-2-07&game=memory   { ok:true, progress:{ '3-1':{ cleared, best:{ 1:점수 } } } }  (game: memory | listen | speed)
//   GET  /api/rank?game=memory&sem=3-1       { ok:true, list:[{ student, cleared, total }] } (최대 40명)
// 게임: memory(카드 뒤집기) | jewel(보석 게임) | listen(듣고 쓰기) | speed(스피드 퀴즈).
//   listen은 놓친 단어, speed는 틀린 단어를 missed에 함께 보낸다.
//   GET  /api/health                         { ok:true, features:['words'] }   (?sheet=1 을 붙이면 시트 연결까지 확인)
//
// 선생님 추가 단어 (시트 '단어' 탭, 처음 쓸 때 스스로 만든다. 교사 코드는 주소가 아니라 POST 본문으로 받는다)
//   GET  /api/words                          { ok, words:[{ id, set, en, ko, emoji, img, source, status, updated }], imgv:{ '4-1':'9f2c1a0b' } }
//                                            '보임' 단어만, 그림 글자는 빼고 그림 버전(img)만
//   GET  /api/word-images?set=4-1&v=버전      { ok, images:{ 아이디:'data:image/webp;base64,…' } }  ('보임' 단어 그림 묶음, v가 맞으면 1년 캐시)
//   POST /api/words/list    본문 { code, set }   그 학기의 모든 단어(숨김·그림 포함) + 전체 요약
//   POST /api/words/save    본문 { code, word }  새로 만들기(id 없음) / 고치기(id 있음, 빠진 칸은 그대로)
//                                            word.image: 없음(undefined)=그대로, ''=그림 지움, 'data:image/…'=새 그림
//   POST /api/words/delete  본문 { code, id }    그 줄 비우기
//   오류: 400 BAD_JSON·BAD_VALUE(field)·BAD_IMAGE·BAD_WORD·DUPLICATE·NO_WORD, 409 FULL(scope 'site'|'set'),
//         401 BAD_CODE, 429 TOO_MANY, 413 TOO_LARGE
//
// 개인정보: 학생은 학년·반·번호(학생 ID)만 받는다. 이름·계정은 받지 않는다.
//           IP 주소는 빈도 제한에만 메모리에서 잠깐 쓰고 시트·로그에 남기지 않는다.
'use strict';

const crypto = require('crypto');
const express = require('express');

const MEMORY_STORE = process.env.MEMORY_STORE === '1';
const PORT = Number(process.env.PORT) || 3000;
const SHEET_ID = String(process.env.SHEET_ID || '').trim();
const TEACHER_CODE = String(process.env.TEACHER_CODE || (MEMORY_STORE ? 'test-code' : '')).trim();
const RATE_LIMIT_PER_MIN = Number(process.env.RATE_LIMIT_PER_MIN) > 0 ? Number(process.env.RATE_LIMIT_PER_MIN) : 600; // 학교는 IP 하나를 여러 반이 함께 씀
const STUDENT_LIMIT_PER_MIN = 30; // 학생 한 명이 1분에 남길 수 있는 기록 수
const CODE_LOCK_MS = 2 * 60 * 1000; // 교사 코드 10번 틀리면 2분 잠금(같은 학교 IP라 선생님도 막히지 않게 짧게)

const TAB = '기록';
// 열 순서를 바꾸지 않는다. 새 열은 맨 끝에만 더한다(예전 시트에는 머리글만 덧붙임).
const HEADER = ['시간', '학생', '학년', '반', '번호', '게임', '학기', '단계', '미션', '단어', '점수', '결과', '걸린시간', '움직임', '놓친단어'];
const LAST_COL = String.fromCharCode(64 + HEADER.length); // 'O'
const CACHE_MS = 30 * 1000;      // 읽기 API는 시트를 30초에 한 번만 읽는다
const WRITE_GAP_MS = MEMORY_STORE ? 0 : 1100; // 시트 쓰기는 1.1초에 한 번씩 모아서 (구글 시트 쓰기 한도: 분당 60번)
const RANK_MAX = 40;

const STUDENT_RE = /^([1-6])-(\d{1,2})-(\d{2})$/;
const GAMES = ['memory', 'jewel', 'listen', 'speed'];
const MISSED_RE = /^[a-z ,]*$/; // 놓친(듣고 쓰기)·틀린(스피드 퀴즈) 단어: 소문자 영어 단어를 , 로 (최대 200자)
const SEM_GAMES = ['memory', 'listen', 'speed']; // 학기가 꼭 있어야 하는 게임

// ---- 선생님 추가 단어 ('단어' 탭) ----
const FEATURES = ['words']; // 교사 화면이 "서버를 다시 배포해야 해요"를 판단하는 데 쓴다
const WORD_TAB = '단어';
// 열 순서를 바꾸지 않는다. 새 열은 맨 끝에만 더한다.
const WORD_HEADER = ['아이디', '학기', '영어', '뜻', '이모지', '그림', '그림출처', '상태', '만든때', '고친때'];
const WORD_LAST_COL = String.fromCharCode(64 + WORD_HEADER.length); // 'J'
const envInt = (name, fallback) => (Number(process.env[name]) > 0 ? Math.floor(Number(process.env[name])) : fallback);
const MAX_WORDS = envInt('MAX_WORDS', 200);                  // '단어' 탭 전체 줄 수
const MAX_WORDS_PER_SET = envInt('MAX_WORDS_PER_SET', 30);   // 한 학기에 더하는 새 단어 수
const WORD_SAVE_PER_MIN = envInt('WORD_SAVE_PER_MIN', 20);   // 같은 IP 단어 저장·지우기 분당 횟수
const WORD_BODY_LIMIT = `${envInt('WORD_BODY_KB', 64)}kb`;   // 단어 API 요청 본문
const WORD_CACHE_MS = 5 * 60 * 1000; // 시트를 직접 고친 경우를 위해 5분마다 다시 읽는다(저장·지우기 때는 바로 갱신)
const IMAGE_MAX_CHARS = 45000;       // 시트 칸 한도(5만 자)에서 여유를 뺀 그림 글자 수
const SET_RE = /^[1-6]-[12]$/;
const EN_RE = /^[a-z]{2,12}$/;
const WORD_ID_RE = /^[a-z0-9]{10}$/;
const STATUS_SHOW = '보임';
const STATUS_HIDE = '숨김';
const IMAGE_RE = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/;
// 짧은 금지어 목록(전부 막을 수는 없다. 최종 확인은 선생님이 한다). 교사 화면 js/services/sheet/words.js에도 같은 목록이 있다.
const BAN_EN_EXACT = ['fuck', 'fucker', 'fucking', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'cock', 'pussy', 'cunt',
  'slut', 'whore', 'porn', 'porno', 'sex', 'sexy', 'nude', 'naked', 'penis', 'vagina', 'boob', 'boobs', 'crap', 'piss',
  'fag', 'faggot', 'nigger', 'nigga', 'retard', 'damn', 'wtf', 'stfu'];
const BAN_EN_PART = ['fuck', 'shit', 'bitch', 'cunt', 'porn', 'nigg', 'whore', 'slut', 'faggot'];
const BAN_KO_PART = ['씨발', '시발', '씨바', '씨빨', 'ㅅㅂ', 'ㅆㅂ', '병신', '븅신', '빙신', 'ㅂㅅ', '개새', '좆', '존나', '졸라',
  '지랄', '염병', '미친놈', '미친년', '썅', '니미', '느금', '엠창', '닥쳐', '섹스', '야동', '창녀', '개년', '개놈', '애미', '애비'];

// ---------------------------------------------------------------------------
// 값 다듬기
// ---------------------------------------------------------------------------
function parseStudent(id) {
  const m = STUDENT_RE.exec(String(id == null ? '' : id).trim());
  if (!m) return null;
  const grade = Number(m[1]);
  const cls = Number(m[2]);
  const num = Number(m[3]);
  if (cls < 1 || num < 1) return null;
  return { student: `${grade}-${cls}-${String(num).padStart(2, '0')}`, grade, cls, num };
}

function intIn(v, min, max) {
  if (v === '' || v === null || v === undefined || typeof v === 'boolean') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r >= min && r <= max ? r : null;
}

function textIn(v, max, re) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v).trim();
  if (s.length > max) return null;
  return re && !re.test(s) ? null : s;
}

// 한국 시간 글자: '2026-12-01 09:12:00' (시트에 적는 모양)
function kstText(ms) {
  return new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}
// '2026-12-01 09:12:00' 또는 ISO → ISO '+09:00'
function toIso(value) {
  if (typeof value === 'number' && Number.isFinite(value)) { // 시트가 날짜 일련번호로 바꿨을 때 (1899-12-30 기준, 한국 시간으로 적힌 값)
    const ms = Math.round((value - 25569) * 86400 * 1000) - 9 * 3600 * 1000;
    return kstIso(ms);
  }
  const s = String(value || '').trim();
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (m) {
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - 9 * 3600 * 1000;
    return kstIso(ms);
  }
  const t = Date.parse(s);
  return Number.isFinite(t) ? kstIso(t) : '';
}
function kstIso(ms) {
  return `${kstText(ms).replace(' ', 'T')}+09:00`;
}

// 들어온 기록(JSON) 검사 → 깨끗한 기록 | { error }
function cleanRecord(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'BAD_RECORD' };
  const s = parseStudent(body.student);
  if (!s) return { error: 'BAD_STUDENT' };
  if (!GAMES.includes(body.game)) return { error: 'BAD_GAME' };
  const sem = textIn(body.sem, 5, /^([1-6]-[12])?$/);
  const level = intIn(body.level, 0, 999);
  const mission = textIn(body.mission, 40, /^[A-Za-z0-9_-]*$/);
  const words = textIn(body.words, 80, /^[A-Za-z& ]*$/);
  const score = intIn(body.score, 0, 1000000);
  const seconds = body.seconds === undefined ? 0 : intIn(body.seconds, 0, 86400);
  const moves = body.moves === undefined ? 0 : intIn(body.moves, 0, 100000);
  const missed = textIn(typeof body.missed === 'string' ? body.missed.toLowerCase() : body.missed, 200, MISSED_RE);
  if (sem === null || level === null || mission === null || words === null || score === null || seconds === null || moves === null
    || missed === null) {
    return { error: 'BAD_VALUE' };
  }
  if (SEM_GAMES.includes(body.game) && !sem) return { error: 'BAD_VALUE' };
  // 시각: 게임이 끝난 때(인터넷이 끊겨 늦게 온 기록도 그때 시각). 이상하면 서버 시각
  const now = Date.now();
  let tsMs = Date.parse(typeof body.ts === 'string' ? body.ts : '');
  if (!Number.isFinite(tsMs) || tsMs > now + 10 * 60 * 1000 || tsMs < now - 60 * 86400 * 1000) tsMs = now;
  const rid = typeof body.rid === 'string' && /^[A-Za-z0-9]{8,40}$/.test(body.rid) ? body.rid : '';
  return {
    record: {
      student: s.student, grade: s.grade, cls: s.cls, num: s.num,
      game: body.game, sem, level, mission, words: words.toUpperCase(),
      score, cleared: body.cleared === true, seconds, moves, missed,
      ts: kstIso(tsMs),
    },
    rid,
  };
}

function toRow(r) {
  return [
    kstText(Date.parse(r.ts)), r.student, r.grade, r.cls, r.num, r.game, r.sem, r.level,
    r.mission, r.words, r.score, r.cleared ? '성공' : '실패', r.seconds, r.moves, r.missed || '',
  ];
}

function fromRow(row) {
  if (!Array.isArray(row)) return null;
  const s = parseStudent(row[1]);
  const game = String(row[5] || '').trim();
  const ts = toIso(row[0]);
  if (!s || !GAMES.includes(game) || !ts) return null;
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.round(n) : 0; };
  return {
    student: s.student, grade: s.grade, cls: s.cls, num: s.num,
    game, sem: String(row[6] == null ? '' : row[6]).trim(), level: num(row[7]),
    mission: String(row[8] == null ? '' : row[8]).trim(), words: String(row[9] == null ? '' : row[9]).trim(),
    score: num(row[10]), cleared: String(row[11]).trim() === '성공', seconds: num(row[12]), moves: num(row[13]),
    missed: (() => { const m = String(row[14] == null ? '' : row[14]).trim().toLowerCase().slice(0, 200); return MISSED_RE.test(m) ? m : ''; })(),
    ts,
  };
}

// ---------------------------------------------------------------------------
// 선생님 추가 단어: 값 다듬기
// ---------------------------------------------------------------------------
const cellText = (v) => String(v == null ? '' : v).trim();
const BAD_CHARS_RE = /[<>\u0000-\u001f\u007f]/; // < > 와 제어 문자는 받지 않는다

// 이모지 0~1개 ('' 또는 그림 글자 하나. 🧑‍🏫처럼 이어 붙은 이모지도 하나로 센다)
function isOneEmoji(s) {
  if (s === '') return true;
  if (s.length > 16 || BAD_CHARS_RE.test(s) || /[A-Za-z0-9가-힣\s]/.test(s)) return false;
  if (!/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(s)) return false;
  if (typeof Intl === 'object' && typeof Intl.Segmenter === 'function') {
    return [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length === 1;
  }
  return true;
}

// 그림 글자 검사: data URL 모양, 45,000자 이하, 풀었을 때 첫 바이트가 그 형식과 맞는지
function isGoodImage(s) {
  if (typeof s !== 'string' || s.length > IMAGE_MAX_CHARS) return false;
  const m = IMAGE_RE.exec(s);
  if (!m || m[2].length % 4 !== 0) return false;
  const head = Buffer.from(m[2].slice(0, 16), 'base64');
  if (m[1] === 'png') return head.length >= 8 && head.toString('hex', 0, 8) === '89504e470d0a1a0a';
  if (m[1] === 'jpeg') return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return head.length >= 12 && head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP';
}

function hasBanned(en, texts) {
  if (en && (BAN_EN_EXACT.includes(en) || BAN_EN_PART.some((w) => en.includes(w)))) return true;
  return texts.some((t) => {
    const flat = String(t || '').toLowerCase().replace(/\s+/g, '');
    if (BAN_KO_PART.some((w) => flat.includes(w)) || BAN_EN_PART.some((w) => flat.includes(w))) return true;
    return String(t || '').toLowerCase().split(/[^a-z]+/).some((w) => w && BAN_EN_EXACT.includes(w));
  });
}

// 들어온 단어(JSON) + 고치기 전 단어 → 깨끗한 단어 | { error, field }
// 빠진 칸(undefined)은 고치기 전 값을 그대로 쓴다. 새 단어는 빠진 칸을 빈 값으로 본다.
function cleanWord(input, prev) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'BAD_VALUE', field: 'word' };
  const pick = (k) => (input[k] === undefined ? (prev ? prev[k] : '') : input[k]);
  const str = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : null);
  const set = str(pick('set'));
  const en = str(pick('en')) === null ? null : str(pick('en')).toLowerCase();
  const ko = str(pick('ko'));
  const emoji = str(pick('emoji'));
  const source = str(pick('source'));
  const status = str(pick('status')) || (prev ? prev.status : STATUS_SHOW);
  const image = input.image === undefined ? (prev ? prev.image : '') : input.image;
  if (set === null || !SET_RE.test(set)) return { error: 'BAD_VALUE', field: 'set' };
  if (en === null || !EN_RE.test(en)) return { error: 'BAD_VALUE', field: 'en' };
  if (ko === null || ko.length > 10 || BAD_CHARS_RE.test(ko)) return { error: 'BAD_VALUE', field: 'ko' };
  if (emoji === null || !isOneEmoji(emoji)) return { error: 'BAD_VALUE', field: 'emoji' };
  if (source === null || source.length > 60 || BAD_CHARS_RE.test(source)) return { error: 'BAD_VALUE', field: 'source' };
  if (status !== STATUS_SHOW && status !== STATUS_HIDE) return { error: 'BAD_VALUE', field: 'status' };
  if (typeof image !== 'string' || (image !== '' && !isGoodImage(image))) return { error: 'BAD_IMAGE', field: 'image' };
  // 뜻이 빈 줄 = 기본 단어에 그림만 더하는 줄 → 그림이 꼭 있어야 한다
  if (!ko && !image) return { error: 'BAD_VALUE', field: 'image' };
  // 새 단어는 그림 또는 이모지 중 하나가 꼭 있어야 한다(카드 뒤집기 그림 카드)
  if (!image && !emoji) return { error: 'BAD_VALUE', field: 'emoji' };
  if (image && !source) return { error: 'BAD_VALUE', field: 'source' };
  if (hasBanned(en, [ko, source])) return { error: 'BAD_WORD', field: 'text' };
  return { word: { set, en, ko, emoji, image, source, status } };
}

// 시트 한 줄 → 단어 | null (규칙에 맞지 않는 줄은 쓰지 않는다)
function wordFromRow(row) {
  if (!Array.isArray(row)) return null;
  const id = cellText(row[0]);
  if (!WORD_ID_RE.test(id)) return null;
  const image = cellText(row[5]);
  const status = cellText(row[7]) === STATUS_HIDE ? STATUS_HIDE : STATUS_SHOW;
  const { word } = cleanWord({
    set: cellText(row[1]), en: cellText(row[2]), ko: cellText(row[3]), emoji: cellText(row[4]),
    image: isGoodImage(image) ? image : '', source: cellText(row[6]), status,
  }, null);
  if (!word) return null;
  return { id, ...word, created: toIso(row[8]), updated: toIso(row[9]) };
}

function wordToRow(w) {
  return [w.id, w.set, w.en, w.ko, w.emoji, w.image, w.source, w.status,
    kstText(Date.parse(w.created) || Date.now()), kstText(Date.parse(w.updated) || Date.now())];
}

const sha8 = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);

// 학생 게임에 나가는 모양 (그림 글자는 빼고 그림 버전만)
function publicWord(w) {
  return {
    id: w.id, set: w.set, en: w.en, ko: w.ko, emoji: w.emoji, img: w.image ? sha8(w.image) : '',
    source: w.source, status: w.status, updated: w.updated,
  };
}

function newWordId(taken) {
  for (;;) {
    let id = 'w';
    for (const b of crypto.randomBytes(9)) id += 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36];
    if (!taken.has(id)) return id;
  }
}

// ---------------------------------------------------------------------------
// 저장소: 구글 시트 (또는 시험용 메모리)
// ---------------------------------------------------------------------------
function createMemoryStore() {
  const rows = [];
  const wordRows = []; // '단어' 탭 2행부터 (지운 줄은 빈 배열)
  const blankRow = () => WORD_HEADER.map(() => '');
  return {
    kind: 'memory',
    async append(newRows) { rows.push(...newRows.map((r) => r.slice())); },
    async readRows() { return rows.map((r) => r.slice()); },
    async readWordRows() { return wordRows.map((r) => r.slice()); },
    // rowNumber: 시트 줄 번호(2부터). 없으면 맨 끝에 더한다.
    async writeWordRow(rowNumber, row) {
      if (rowNumber) {
        while (wordRows.length < rowNumber - 1) wordRows.push(blankRow());
        wordRows[rowNumber - 2] = row.slice();
      } else {
        wordRows.push(row.slice());
      }
    },
    async clearWordRow(rowNumber) { if (wordRows[rowNumber - 2]) wordRows[rowNumber - 2] = []; },
  };
}

function createSheetStore() {
  let sheetsApi = null;
  let ready = null;
  const range = (a1) => `'${TAB}'!${a1}`;

  function api() {
    if (sheetsApi) return sheetsApi;
    if (!SHEET_ID) throw Object.assign(new Error('SHEET_ID 비밀값이 없어요.'), { code: 'NOT_CONFIGURED' });
    let key;
    try {
      key = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '');
    } catch {
      throw Object.assign(new Error('GOOGLE_SERVICE_ACCOUNT_JSON 비밀값이 올바른 JSON이 아니에요.'), { code: 'NOT_CONFIGURED' });
    }
    if (!key || !key.client_email || !key.private_key) {
      throw Object.assign(new Error('서비스 계정 키에 client_email, private_key가 없어요.'), { code: 'NOT_CONFIGURED' });
    }
    const { google } = require('googleapis'); // 시험 모드(MEMORY_STORE)에서는 불러오지 않는다
    const auth = new google.auth.JWT({
      email: key.client_email,
      key: String(key.private_key).replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    sheetsApi = google.sheets({ version: 'v4', auth });
    return sheetsApi;
  }

  // 처음 한 번: '기록' 탭과 머리글이 없으면 만든다.
  // 예전 시트(머리글 14칸, '움직임'까지)는 기록은 그대로 두고 끝에 '놓친단어' 머리글만 덧붙인다.
  function ensureTab() {
    if (!ready) {
      ready = (async () => {
        const sheets = api();
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties.title' });
        const titles = (meta.data.sheets || []).map((s) => s.properties && s.properties.title);
        if (!titles.includes(TAB)) {
          await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SHEET_ID,
            requestBody: { requests: [{ addSheet: { properties: { title: TAB, gridProperties: { frozenRowCount: 1 } } } }] },
          });
        }
        const head = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: range(`A1:${LAST_COL}1`) });
        const first = (head.data.values && head.data.values[0]) || [];
        if (!first.length) {
          await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID, range: range(`A1:${LAST_COL}1`), valueInputOption: 'RAW',
            requestBody: { values: [HEADER] },
          });
        } else if (first.length < HEADER.length) {
          const from = String.fromCharCode(65 + first.length);
          await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID, range: range(`${from}1:${LAST_COL}1`), valueInputOption: 'RAW',
            requestBody: { values: [HEADER.slice(first.length)] },
          });
        }
      })().catch((err) => { ready = null; throw err; });
    }
    return ready;
  }

  // 처음 단어 API를 쓸 때 한 번: '단어' 탭과 머리글이 없으면 만든다. ('기록' 탭은 건드리지 않는다)
  let wordReady = null;
  const wordRange = (a1) => `'${WORD_TAB}'!${a1}`;
  function ensureWordTab() {
    if (!wordReady) {
      wordReady = (async () => {
        const sheets = api();
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties.title' });
        const titles = (meta.data.sheets || []).map((s) => s.properties && s.properties.title);
        if (!titles.includes(WORD_TAB)) {
          await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SHEET_ID,
            requestBody: { requests: [{ addSheet: { properties: { title: WORD_TAB, gridProperties: { frozenRowCount: 1 } } } }] },
          });
        }
        const head = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: wordRange(`A1:${WORD_LAST_COL}1`) });
        const first = (head.data.values && head.data.values[0]) || [];
        if (first.length < WORD_HEADER.length) {
          const from = String.fromCharCode(65 + first.length);
          await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID, range: wordRange(`${from}1:${WORD_LAST_COL}1`), valueInputOption: 'RAW',
            requestBody: { values: [WORD_HEADER.slice(first.length)] },
          });
        }
      })().catch((err) => { wordReady = null; throw err; });
    }
    return wordReady;
  }

  return {
    kind: 'sheet',
    async append(newRows) {
      await ensureTab();
      // RAW: 적은 글자 그대로 저장 ('3-1'이 날짜로, '='로 시작하는 글자가 수식으로 바뀌지 않게)
      await api().spreadsheets.values.append({
        spreadsheetId: SHEET_ID, range: range(`A:${LAST_COL}`), valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
        requestBody: { values: newRows },
      });
    },
    async readRows() {
      await ensureTab();
      const res = await api().spreadsheets.values.get({
        spreadsheetId: SHEET_ID, range: range(`A2:${LAST_COL}`),
        valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'FORMATTED_STRING',
      });
      return res.data.values || [];
    },

    // ---- '단어' 탭 (선생님 추가 단어) ----
    async readWordRows() {
      await ensureWordTab();
      const res = await api().spreadsheets.values.get({
        spreadsheetId: SHEET_ID, range: wordRange(`A2:${WORD_LAST_COL}`),
        valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'FORMATTED_STRING',
      });
      return res.data.values || [];
    },
    // rowNumber: 시트 줄 번호(2부터)면 그 줄을 덮어쓰고, 없으면 맨 끝에 한 줄 더한다.
    async writeWordRow(rowNumber, row) {
      await ensureWordTab();
      if (rowNumber) {
        await api().spreadsheets.values.update({
          spreadsheetId: SHEET_ID, range: wordRange(`A${rowNumber}:${WORD_LAST_COL}${rowNumber}`), valueInputOption: 'RAW',
          requestBody: { values: [row] },
        });
      } else {
        await api().spreadsheets.values.append({
          spreadsheetId: SHEET_ID, range: wordRange(`A:${WORD_LAST_COL}`), valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
          requestBody: { values: [row] },
        });
      }
    },
    async clearWordRow(rowNumber) {
      await ensureWordTab();
      await api().spreadsheets.values.clear({
        spreadsheetId: SHEET_ID, range: wordRange(`A${rowNumber}:${WORD_LAST_COL}${rowNumber}`),
      });
    },
  };
}

const store = MEMORY_STORE ? createMemoryStore() : createSheetStore();

// ---- 읽기 캐시 (30초) ----
let cache = null;      // { at, records }
let reading = null;    // 동시에 여러 요청이 와도 시트는 한 번만 읽는다
async function getRecords() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.records;
  if (!reading) {
    reading = store.readRows()
      .then((rows) => {
        const records = rows.map(fromRow).filter(Boolean);
        cache = { at: Date.now(), records };
        return records;
      })
      .finally(() => { reading = null; });
  }
  return reading;
}

// ---- 쓰기: 들어온 기록을 모아 한 번에 시트에 붙인다 ----
// 선생님 단어 저장·지우기(job)도 같은 줄을 1.1초 간격으로 거친다(서비스 계정 하나가 쓰기 한도를 함께 쓴다).
const waiting = [];   // [{ record, resolve, reject }] 또는 [{ job, resolve, reject }]
let writing = null;
let lastWrite = 0;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

function startWriting() {
  if (!writing) writing = writeLoop().finally(() => { writing = null; });
}
function saveRecord(record) {
  return new Promise((resolve, reject) => {
    waiting.push({ record, resolve, reject });
    startWriting();
  });
}
// job: 시트를 읽고 쓰는 async 함수. 기록 묶음과 섞이지 않게 하나씩 차례로 한다.
function queueWordJob(job) {
  return new Promise((resolve, reject) => {
    waiting.push({ job, resolve, reject });
    startWriting();
  });
}
async function writeLoop() {
  while (waiting.length) {
    const gap = lastWrite + WRITE_GAP_MS - Date.now();
    if (gap > 0) await sleep(gap);
    if (waiting[0].job) {
      const item = waiting.shift();
      try {
        item.resolve(await item.job());
      } catch (err) {
        item.reject(err);
      }
      lastWrite = Date.now();
      continue;
    }
    let n = 0;
    while (n < waiting.length && n < 500 && !waiting[n].job) n += 1;
    const batch = waiting.splice(0, n);
    try {
      await store.append(batch.map((b) => toRow(b.record)));
      if (cache) cache.records.push(...batch.map((b) => b.record)); // 방금 쓴 줄은 캐시에도 바로 넣는다
      batch.forEach((b) => b.resolve());
    } catch (err) {
      batch.forEach((b) => b.reject(err));
    }
    lastWrite = Date.now();
  }
}

// ---- 선생님 추가 단어: 읽기 캐시 ----
// '단어' 탭 전체를 한 번 읽어 메모리에 둔다. 저장·지우기 때 바로 다시 만들고, 시트를 직접 고친 경우를 위해 5분마다 다시 읽는다.
let wordCache = null;   // { at, words, visible, imgv, images }
let wordReading = null;
let wordGen = 0;        // 저장·지우기 때마다 1씩 늘어난다(그 사이 끝난 옛 읽기 결과는 버린다)

// 시트 줄들 → { words:[{ ...단어, row }], empty:[빈 줄 번호] }
function wordsFromRows(rows) {
  const words = [];
  const empty = [];
  const seenIds = new Set();
  (rows || []).forEach((row, i) => {
    const rowNumber = i + 2;
    if (!Array.isArray(row) || row.every((c) => cellText(c) === '')) { empty.push(rowNumber); return; }
    const w = wordFromRow(row);
    if (w && !seenIds.has(w.id)) { seenIds.add(w.id); words.push({ ...w, row: rowNumber }); }
  });
  return { words, empty };
}

function buildWordCache(words) {
  const visible = words.filter((w) => w.status === STATUS_SHOW);
  const images = {};
  const imgv = {};
  for (const w of visible) {
    if (!w.image) continue;
    (images[w.set] || (images[w.set] = {}))[w.id] = w.image;
  }
  for (const set of Object.keys(images)) {
    const ids = Object.keys(images[set]).sort();
    imgv[set] = sha8(ids.map((id) => `${id}:${sha8(images[set][id])}`).join('|'));
  }
  wordCache = { at: Date.now(), words, visible: visible.map(publicWord), imgv, images };
  return wordCache;
}

// 시트에서 새로 읽는다. 읽는 사이 저장·지우기가 없었을 때만 캐시를 바꾼다(저장·지우기가 만든 더 새 캐시를 덮지 않게).
async function readWordsFresh() {
  const gen = wordGen;
  const { words } = wordsFromRows(await store.readWordRows());
  if (gen === wordGen) buildWordCache(words);
  return words;
}

async function getWordCache() {
  if (wordCache && Date.now() - wordCache.at < WORD_CACHE_MS) return wordCache;
  if (!wordReading) {
    wordReading = readWordsFresh()
      .then((words) => wordCache || buildWordCache(words))
      .finally(() => { wordReading = null; });
  }
  return wordReading;
}

function wordFail(status, error, extra) {
  return Object.assign(new Error(error), { wordStatus: status, wordError: error, extra: extra || {} });
}

// 저장(새로 만들기·고치기). 쓰기 줄 안에서 시트를 새로 읽어 검사한 뒤 쓴다(동시에 두 번 저장해도 중복이 생기지 않게).
function saveWord(input) {
  return queueWordJob(async () => {
    const { words, empty } = wordsFromRows(await store.readWordRows());
    const id = typeof input.id === 'string' ? input.id.trim() : '';
    let prev = null;
    if (id) {
      prev = words.find((w) => w.id === id);
      if (!prev) throw wordFail(400, 'NO_WORD');
    }
    const { word, error, field } = cleanWord(input, prev);
    if (error) throw wordFail(400, error, { field });
    const others = words.filter((w) => w.id !== id);
    if (others.some((w) => w.en === word.en)) throw wordFail(400, 'DUPLICATE', { field: 'en' });
    if (!prev && words.length >= MAX_WORDS) throw wordFail(409, 'FULL', { scope: 'site', max: MAX_WORDS });
    const isNewWord = Boolean(word.ko); // 뜻이 빈 줄(그림만 더하기)은 학기 단어 수에 세지 않는다
    const wasCounted = prev && prev.ko && prev.set === word.set;
    if (isNewWord && !wasCounted && others.filter((w) => w.set === word.set && w.ko).length >= MAX_WORDS_PER_SET) {
      throw wordFail(409, 'FULL', { scope: 'set', max: MAX_WORDS_PER_SET });
    }
    const now = kstIso(Date.now());
    const saved = {
      id: prev ? prev.id : newWordId(new Set(words.map((w) => w.id))),
      ...word,
      created: prev && prev.created ? prev.created : now,
      updated: now,
    };
    const row = prev ? prev.row : (empty.length ? empty[0] : 0); // 지운 빈 줄이 있으면 그 줄을 다시 쓴다
    await store.writeWordRow(row, wordToRow(saved));
    wordGen += 1;
    buildWordCache([...others, { ...saved, row }].sort((a, b) => (a.row || 1e9) - (b.row || 1e9)));
    return saved;
  });
}

// 지우기: 그 줄을 비운다(이미 없으면 그대로 성공)
function deleteWord(id) {
  return queueWordJob(async () => {
    const { words } = wordsFromRows(await store.readWordRows());
    const target = words.find((w) => w.id === id);
    if (!target) return { gone: true };
    await store.clearWordRow(target.row);
    wordGen += 1;
    buildWordCache(words.filter((w) => w.id !== id));
    return { gone: false };
  });
}

// 교사 화면에 보내는 모양 (숨김·그림 포함)
function teacherWord(w) {
  return { ...publicWord(w), image: w.image, created: w.created };
}

// 같은 기록이 두 번 오면(인터넷이 느려 게임이 다시 보낸 경우) 한 번만 적는다
const seenRids = new Map(); // rid → 받은 시각
function seen(rid) {
  if (!rid) return false;
  if (seenRids.has(rid)) return true;
  seenRids.set(rid, Date.now());
  if (seenRids.size > 20000) {
    const cut = Date.now() - 6 * 3600 * 1000;
    for (const [k, t] of seenRids) if (t < cut || seenRids.size > 15000) seenRids.delete(k);
  }
  return false;
}

// ---------------------------------------------------------------------------
// 집계
// ---------------------------------------------------------------------------
// 학생 진행: 학기별 깬 단계와 단계별 최고 점수 (성공한 기록만)
function progressOf(records, student, game) {
  const out = {};
  for (const r of records) {
    if (r.student !== student || r.game !== game || !r.cleared) continue;
    const p = out[r.sem] || (out[r.sem] = { cleared: 0, best: {} });
    p.cleared = Math.max(p.cleared, r.level);
    p.best[r.level] = Math.max(p.best[r.level] || 0, r.score);
  }
  return out;
}

// 순위: 단계별 최고 점수를 더한 점수 순 (성공한 기록만)
function rankOf(records, game, sem) {
  const byStudent = new Map();
  for (const r of records) {
    if (r.game !== game || !r.cleared || (sem && r.sem !== sem)) continue;
    const x = byStudent.get(r.student) || { student: r.student, cleared: 0, best: {} };
    x.cleared = Math.max(x.cleared, r.level);
    x.best[r.level] = Math.max(x.best[r.level] || 0, r.score);
    byStudent.set(r.student, x);
  }
  return [...byStudent.values()]
    .map((x) => ({ student: x.student, cleared: x.cleared, total: Object.values(x.best).reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total || b.cleared - a.cleared || a.student.localeCompare(b.student))
    .slice(0, RANK_MAX);
}

// ---------------------------------------------------------------------------
// 보호: 빈도 제한, 교사 코드 확인
// ---------------------------------------------------------------------------
// Cloud Run(구글 앞단)은 실제 접속 주소를 X-Forwarded-For 맨 끝에 붙인다.
// 맨 앞 값은 요청하는 쪽이 마음대로 넣을 수 있어서 쓰지 않는다.
function clientIp(req) {
  const parts = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  const fwd = parts.length ? parts[parts.length - 1] : '';
  return fwd || (req.socket && req.socket.remoteAddress) || 'unknown';
}

const hits = new Map();     // ip → { start, count }   (메모리에만, 1분 창)
const badCodes = new Map(); // ip → { start, count }   (메모리에만, 2분 창)
const perStudent = new Map(); // 학생 ID → { start, count } (메모리에만, 1분 창)
const wordWrites = new Map(); // ip → { start, count }  단어 저장·지우기 (메모리에만, 1분 창)
function bump(map, ip, windowMs) {
  const now = Date.now();
  let h = map.get(ip);
  if (!h || now - h.start >= windowMs) { h = { start: now, count: 0 }; map.set(ip, h); }
  h.count += 1;
  return h.count;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, h] of hits) if (now - h.start >= 60 * 1000) hits.delete(ip);
  for (const [ip, h] of badCodes) if (now - h.start >= CODE_LOCK_MS) badCodes.delete(ip);
  for (const [id, h] of perStudent) if (now - h.start >= 60 * 1000) perStudent.delete(id);
  for (const [ip, h] of wordWrites) if (now - h.start >= 60 * 1000) wordWrites.delete(ip);
}, 60 * 1000).unref();

function sameCode(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// 단어 API의 교사 코드 확인 (코드는 POST 본문으로 받는다). 기록 API와 같은 잠금(badCodes)을 쓴다.
// 통과하면 true, 아니면 응답을 보내고 false
function teacherOk(req, res, code) {
  const ip = clientIp(req);
  const fails = badCodes.get(ip);
  if (fails && fails.count >= 10 && Date.now() - fails.start < CODE_LOCK_MS) {
    res.status(429).json({ ok: false, error: 'TOO_MANY' });
    return false;
  }
  if (!TEACHER_CODE) {
    res.status(500).json({ ok: false, error: 'NOT_CONFIGURED' });
    return false;
  }
  const value = typeof code === 'string' ? code.trim() : '';
  if (!value || !sameCode(value, TEACHER_CODE)) {
    bump(badCodes, ip, CODE_LOCK_MS);
    res.status(401).json({ ok: false, error: 'BAD_CODE' });
    return false;
  }
  return true;
}

// text/plain 본문(JSON 글자) → 객체 | null
function jsonBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return null; }
  }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}

function errorCode(err) {
  if (err && err.code === 'NOT_CONFIGURED') return 'NOT_CONFIGURED';
  return 'SHEET_ERROR';
}
function logError(where, err) {
  // 학생 정보·IP는 남기지 않는다
  console.error(`[${where}]`, err && err.message ? err.message : err);
}

// ---------------------------------------------------------------------------
// 서버
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Access-Control-Max-Age', '86400');
  res.set('X-Content-Type-Options', 'nosniff');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  return next();
});

// 빈도 제한: 같은 IP 분당 RATE_LIMIT_PER_MIN번 (연결 확인은 빼고)
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (bump(hits, clientIp(req), 60 * 1000) > RATE_LIMIT_PER_MIN) {
    res.set('Retry-After', '60');
    return res.status(429).json({ ok: false, error: 'TOO_MANY' });
  }
  return next();
});

app.get('/', (req, res) => {
  res.type('html').send('<!doctype html><meta charset="utf-8"><title>Fun English 기록 서버</title>'
    + '<p style="font:18px/1.6 sans-serif;margin:40px">Fun English 기록 서버가 켜져 있어요. '
    + '연결 확인: <a href="api/health">api/health</a></p>');
});

app.get('/api/health', async (req, res) => {
  if (req.query.sheet !== '1') return res.json({ ok: true, features: FEATURES });
  try {
    const records = await getRecords();
    return res.json({ ok: true, features: FEATURES, store: store.kind, rows: records.length });
  } catch (err) {
    logError('health', err);
    return res.status(500).json({ ok: false, error: errorCode(err), message: String(err.message || '') });
  }
});

// 기록 한 줄 추가. 게임은 2xx·400이면 대기열에서 지우고, 429·5xx면 30초 뒤 다시 보낸다.
app.post('/api/record', express.text({ type: () => true, limit: '8kb' }), async (req, res) => {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: 'BAD_JSON' }); }
  }
  const { record, rid, error } = cleanRecord(body);
  if (error) return res.status(400).json({ ok: false, error });
  if (seen(rid)) return res.json({ ok: true, duplicate: true });
  if (bump(perStudent, record.student, 60 * 1000) > STUDENT_LIMIT_PER_MIN) {
    res.set('Retry-After', '60');
    return res.status(429).json({ ok: false, error: 'TOO_MANY' });
  }
  try {
    await saveRecord(record);
    return res.json({ ok: true });
  } catch (err) {
    if (rid) seenRids.delete(rid); // 다시 보내면 받을 수 있게
    logError('record', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 전체 기록 (교사 코드 필요)
app.get('/api/records', async (req, res) => {
  const ip = clientIp(req);
  const fails = badCodes.get(ip);
  if (fails && fails.count >= 10 && Date.now() - fails.start < CODE_LOCK_MS) {
    return res.status(429).json({ ok: false, error: 'TOO_MANY' });
  }
  if (!TEACHER_CODE) return res.status(500).json({ ok: false, error: 'NOT_CONFIGURED' });
  const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
  if (!code || !sameCode(code, TEACHER_CODE)) {
    bump(badCodes, ip, CODE_LOCK_MS);
    return res.status(401).json({ ok: false, error: 'BAD_CODE' });
  }
  try {
    const records = await getRecords();
    return res.json({ ok: true, records });
  } catch (err) {
    logError('records', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 한 학생의 진행 (카드 뒤집기·듣고 쓰기·스피드 퀴즈: 학기별 깬 단계·최고 점수)
app.get('/api/player', async (req, res) => {
  const s = parseStudent(req.query.student);
  const game = String(req.query.game || 'memory');
  if (!s || !GAMES.includes(game)) return res.status(400).json({ ok: false, error: 'BAD_VALUE' });
  try {
    return res.json({ ok: true, progress: progressOf(await getRecords(), s.student, game) });
  } catch (err) {
    logError('player', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 순위 (최대 40명). 학생 ID만 나간다.
app.get('/api/rank', async (req, res) => {
  const game = String(req.query.game || 'memory');
  const sem = String(req.query.sem || '');
  if (!GAMES.includes(game) || !/^([1-6]-[12])?$/.test(sem)) return res.status(400).json({ ok: false, error: 'BAD_VALUE' });
  try {
    return res.json({ ok: true, list: rankOf(await getRecords(), game, sem) });
  } catch (err) {
    logError('rank', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// ---------------------------------------------------------------------------
// 선생님 추가 단어
// ---------------------------------------------------------------------------
// '보임' 단어 목록(그림 글자 빼고) + 학기별 그림 묶음 버전. 교사 코드 없이 열린다(학생 게임이 읽는다).
app.get('/api/words', async (req, res) => {
  try {
    const c = await getWordCache();
    return res.json({ ok: true, words: c.visible, imgv: c.imgv });
  } catch (err) {
    logError('words', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 한 학기의 '보임' 단어 그림 묶음. 주소의 v가 지금 버전과 같으면 브라우저가 1년 동안 다시 받지 않게 한다.
app.get('/api/word-images', async (req, res) => {
  const set = String(req.query.set || '');
  if (!SET_RE.test(set)) return res.status(400).json({ ok: false, error: 'BAD_VALUE' });
  try {
    const c = await getWordCache();
    const v = String(req.query.v || '');
    if (v && v === c.imgv[set]) res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.json({ ok: true, images: c.images[set] || {} });
  } catch (err) {
    logError('word-images', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

const wordBody = express.text({ type: () => true, limit: WORD_BODY_LIMIT });

// 교사 화면: 그 학기의 모든 단어(숨김·그림 포함)와 전체 요약. set이 비면 모든 학기.
app.post('/api/words/list', wordBody, async (req, res) => {
  const body = jsonBody(req);
  if (!body) return res.status(400).json({ ok: false, error: 'BAD_JSON' });
  if (!teacherOk(req, res, body.code)) return undefined;
  const set = typeof body.set === 'string' ? body.set.trim() : '';
  if (set && !SET_RE.test(set)) return res.status(400).json({ ok: false, error: 'BAD_VALUE', field: 'set' });
  try {
    const words = await readWordsFresh(); // 교사 화면은 늘 시트에서 새로 읽는다(시트를 직접 고친 것도 보이게)
    return res.json({
      ok: true,
      words: words.filter((w) => !set || w.set === set).map(teacherWord),
      all: words.map((w) => ({ id: w.id, set: w.set, en: w.en, ko: w.ko, status: w.status, img: Boolean(w.image) })),
      max: MAX_WORDS,
      perSet: MAX_WORDS_PER_SET,
    });
  } catch (err) {
    logError('words-list', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 저장·지우기 공통 입구: 본문 → 빈도 제한 → 교사 코드
function wordWriteGate(req, res) {
  const body = jsonBody(req);
  if (!body) { res.status(400).json({ ok: false, error: 'BAD_JSON' }); return null; }
  if (bump(wordWrites, clientIp(req), 60 * 1000) > WORD_SAVE_PER_MIN) {
    res.set('Retry-After', '60');
    res.status(429).json({ ok: false, error: 'TOO_MANY' });
    return null;
  }
  return teacherOk(req, res, body.code) ? body : null;
}
function wordWriteError(res, where, err) {
  if (err && err.wordError) return res.status(err.wordStatus).json({ ok: false, error: err.wordError, ...err.extra });
  logError(where, err);
  return res.status(500).json({ ok: false, error: errorCode(err) });
}

app.post('/api/words/save', wordBody, async (req, res) => {
  const body = wordWriteGate(req, res);
  if (!body) return undefined;
  if (!body.word || typeof body.word !== 'object' || Array.isArray(body.word)) {
    return res.status(400).json({ ok: false, error: 'BAD_VALUE', field: 'word' });
  }
  try {
    const saved = await saveWord(body.word);
    return res.json({ ok: true, word: teacherWord(saved) });
  } catch (err) {
    return wordWriteError(res, 'words-save', err);
  }
});

app.post('/api/words/delete', wordBody, async (req, res) => {
  const body = wordWriteGate(req, res);
  if (!body) return undefined;
  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!WORD_ID_RE.test(id)) return res.status(400).json({ ok: false, error: 'BAD_VALUE', field: 'id' });
  try {
    const out = await deleteWord(id);
    return res.json({ ok: true, ...out });
  } catch (err) {
    return wordWriteError(res, 'words-delete', err);
  }
});

app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'NOT_FOUND' }));

// 본문이 너무 크거나 망가졌을 때
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) logError('server', err);
  res.status(status).json({ ok: false, error: status === 413 ? 'TOO_LARGE' : 'BAD_REQUEST' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Fun English 기록 서버: 포트 ${PORT}, 저장소 ${store.kind}`);
    if (MEMORY_STORE) console.log('시험 모드(MEMORY_STORE=1): 기록을 메모리에만 저장해요. 서버를 끄면 사라져요.');
    if (!TEACHER_CODE) console.warn('TEACHER_CODE 비밀값이 없어 교사 대시보드에 들어갈 수 없어요.');
  });
}

module.exports = { app, cleanRecord, toRow, fromRow, progressOf, rankOf, cleanWord, isGoodImage, wordFromRow };
