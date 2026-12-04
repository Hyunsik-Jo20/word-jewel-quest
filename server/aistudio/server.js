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
//
// API (모든 응답에 Access-Control-Allow-Origin: *)
//   POST /api/record                         본문: 기록 JSON 문자열 (Content-Type: text/plain)
//   GET  /api/records?code=교사코드           { ok:true, records:[...] } | { ok:false, error:'BAD_CODE' }
//   GET  /api/player?student=4-2-07&game=memory   { ok:true, progress:{ '3-1':{ cleared, best:{ 1:점수 } } } }  (game: memory | listen | speed)
//   GET  /api/rank?game=memory&sem=3-1       { ok:true, list:[{ student, cleared, total }] } (최대 40명)
// 게임: memory(카드 뒤집기) | jewel(보석 게임) | listen(듣고 쓰기) | speed(스피드 퀴즈).
//   listen은 놓친 단어, speed는 틀린 단어를 missed에 함께 보낸다.
//   GET  /api/health                         { ok:true, features:['word-requests','word-plan'] }   (?sheet=1 을 붙이면 시트 연결까지 확인)
//
// 단어 요청 (교사 화면 "단어 목록"에서 원본 관리자에게 보내는 영어 단어. 시트 '요청' 탭, 처음 쓸 때 스스로 만든다)
//   POST /api/word-requests       본문 { words:['penguin', …], note:'', site:'학교사이트주소' }  (교사 코드 없음, 누구나)
//                                 { ok:true, saved:['penguin'], duplicate:['apple'] }  (같은 사이트·같은 단어는 하루 한 번만 적는다)
//                                 오류: 400 BAD_JSON·BAD_VALUE(field, word)·BAD_WORD(word), 429 TOO_MANY(scope 'ip'|'ip-day'|'day'), 413 TOO_LARGE
//   POST /api/word-requests/list  본문 { code }  (교사 코드, 기록 읽기와 같은 잠금)
//                                 { ok:true, total, words:[{ word, count, sites, first, last, done, notes }] }  많이 요청한 순
//   학생 정보·교사 코드는 요청에 싣지 않는다. 그림은 받지 않는다(그림은 원본 관리자가 만들어 저장소에 넣는다).
//
// 학기 배정 고치기 (교육과정 권장 단어 799개의 계획 학기·뜻. 기본값은 저장소 data/word-plan-2022.js,
//                  원본 관리자가 "단어 목록"에서 고친 값만 시트 '배정' 탭에 단어 하나에 한 줄로 둔다. 처음 쓸 때 스스로 만든다)
//   GET  /api/word-plan           (누구나) { ok:true, plan:{ about:['5-1','~에 대해'], … }, at:'마지막 고친때(ISO)' }  뜻 ''은 기본 뜻 그대로
//   POST /api/word-plan/save      본문 { code, word, set:'5-1', ko:'' }  (교사 코드, 기록 읽기와 같은 잠금) 같은 단어 줄은 덮어쓴다
//                                 { ok:true, word, set, ko, at } / 400 BAD_JSON·BAD_VALUE(field) / 401 BAD_CODE / 429 TOO_MANY
//   POST /api/word-plan/reset     본문 { code, word }  그 단어의 고친 값(줄)을 지워 기본값으로 → { ok:true, word, removed, at }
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

// ---- 단어 요청 ('요청' 탭) ----
const FEATURES = ['word-requests', 'word-plan']; // 교사 화면이 "이 서버가 단어 요청·학기 배정 고치기를 받는지" 알 때 쓴다
const REQ_TAB = '요청';
// 열 순서를 바꾸지 않는다. '처리'는 원본 관리자가 시트에서 직접 적는다(반영 / 보류).
const REQ_HEADER = ['요청때', '단어', '메모', '사이트', '처리'];
const REQ_LAST_COL = String.fromCharCode(64 + REQ_HEADER.length); // 'E'
const REQ_WORD_RE = /^[a-z][a-z' -]{0,23}$/; // 소문자 영어로 시작, 24자까지 (twenty-first, ice cream, o'clock)
const REQ_MAX_WORDS = 20;           // 요청 한 번에 보내는 단어 수
const REQ_NOTE_MAX = 60;            // 메모(예: 교과서 단원) 글자 수
const REQ_SITE_MAX = 100;           // 보낸 사이트 주소 글자 수
const REQ_SITE_RE = /^[a-z0-9.\-/:_~%]*$/;
const REQ_PER_MIN = 10;             // 같은 IP 분당 요청 수
const REQ_DAY_MAX = 500;            // 서버 전체 하루(한국 시간) 받는 단어 수
const REQ_IP_DAY_MAX = 100;         // 같은 IP 하루 받는 단어 수 (학교는 IP 하나를 함께 씀)
const REQ_BODY_LIMIT = '4kb';
const BAD_CHARS_RE = /[<>\u0000-\u001f\u007f]/; // < > 와 제어 문자는 받지 않는다
// 짧은 금지어 목록(전부 막을 수는 없다. 최종 확인은 원본 관리자가 한다). 교사 화면 js/services/sheet/words.js에도 같은 영어 목록이 있다.
const BAN_EN_EXACT = ['fuck', 'fucker', 'fucking', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'cock', 'pussy', 'cunt',
  'slut', 'whore', 'porn', 'porno', 'sex', 'sexy', 'nude', 'naked', 'penis', 'vagina', 'boob', 'boobs', 'crap', 'piss',
  'fag', 'faggot', 'nigger', 'nigga', 'retard', 'damn', 'wtf', 'stfu'];
const BAN_EN_PART = ['fuck', 'shit', 'bitch', 'cunt', 'porn', 'nigg', 'whore', 'slut', 'faggot'];
const BAN_KO_PART = ['씨발', '시발', '씨바', '씨빨', 'ㅅㅂ', 'ㅆㅂ', '병신', '븅신', '빙신', 'ㅂㅅ', '개새', '좆', '존나', '졸라',
  '지랄', '염병', '미친놈', '미친년', '썅', '니미', '느금', '엠창', '닥쳐', '섹스', '야동', '창녀', '개년', '개놈', '애미', '애비'];

// ---- 학기 배정 ('배정' 탭) ----
const PLAN_TAB = '배정';
// 열 순서를 바꾸지 않는다. 서버는 단어·학기·뜻·고친때만 쓰고, '메모'는 원본 관리자가 시트에서 직접 적는다.
const PLAN_HEADER = ['단어', '학기', '뜻', '고친때', '메모'];
const PLAN_LAST_COL = String.fromCharCode(64 + PLAN_HEADER.length); // 'E'
const PLAN_SET_RE = /^[3-6]-[12]$/; // 3-1 ~ 6-2
const PLAN_KO_MAX = 20;             // 뜻 글자 수 (빈 뜻 = 기본 뜻 그대로)
const PLAN_PER_MIN = 30;            // 같은 IP 분당 고치기(저장·기본값으로) 수
const PLAN_CACHE_MS = 60 * 1000;    // 배정 읽기는 시트를 1분에 한 번만 (고치면 바로 갱신)
const PLAN_RETRY_MS = 10 * 1000;    // 배정 읽기에 실패하면 10초 동안 다시 읽지 않고 옛 값(있으면)을 준다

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
// 단어 요청: 값 다듬기
// ---------------------------------------------------------------------------
// 영어 단어 하나: 앞뒤 빈칸을 지우고, 가운데 빈칸은 한 칸으로, 소문자로
const cleanReqWord = (v) => String(v).trim().replace(/\s+/g, ' ').toLowerCase();

function hasBannedWord(word) {
  return word.split(/[^a-z]+/).some((w) => w && BAN_EN_EXACT.includes(w))
    || BAN_EN_PART.some((w) => word.replace(/[^a-z]/g, '').includes(w));
}
function hasBannedText(text) {
  const flat = String(text || '').toLowerCase().replace(/\s+/g, '');
  if (BAN_KO_PART.some((w) => flat.includes(w)) || BAN_EN_PART.some((w) => flat.includes(w))) return true;
  return String(text || '').toLowerCase().split(/[^a-z]+/).some((w) => w && BAN_EN_EXACT.includes(w));
}

// 들어온 단어 요청(JSON) 검사 → { words, note, site } | { error, field, word? }
function cleanWordRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'BAD_VALUE', field: 'body' };
  if (!Array.isArray(body.words) || body.words.length < 1 || body.words.length > REQ_MAX_WORDS) {
    return { error: 'BAD_VALUE', field: 'words', max: REQ_MAX_WORDS };
  }
  const words = [];
  for (const raw of body.words) {
    if (typeof raw !== 'string') return { error: 'BAD_VALUE', field: 'words' };
    const w = cleanReqWord(raw);
    if (!REQ_WORD_RE.test(w)) return { error: 'BAD_VALUE', field: 'words', word: w.slice(0, 24) };
    if (hasBannedWord(w)) return { error: 'BAD_WORD', field: 'words', word: w };
    if (!words.includes(w)) words.push(w);
  }
  const note = body.note === undefined || body.note === null ? '' : body.note;
  if (typeof note !== 'string') return { error: 'BAD_VALUE', field: 'note' };
  const noteText = note.trim();
  if (noteText.length > REQ_NOTE_MAX || BAD_CHARS_RE.test(noteText)) return { error: 'BAD_VALUE', field: 'note' };
  if (hasBannedText(noteText)) return { error: 'BAD_WORD', field: 'note' };
  const site = body.site === undefined || body.site === null ? '' : body.site;
  if (typeof site !== 'string') return { error: 'BAD_VALUE', field: 'site' };
  const siteText = site.trim().toLowerCase();
  if (siteText.length > REQ_SITE_MAX || !REQ_SITE_RE.test(siteText)) return { error: 'BAD_VALUE', field: 'site' };
  return { words, note: noteText, site: siteText };
}

// '요청' 탭 줄들 → 단어별 모음 [{ word, count, sites, first, last, done, notes }] (많이 요청한 순)
// done: 그 단어 줄 가운데 '처리' 칸에 '반영'이 하나라도 있으면 '반영', 없고 '보류'가 있으면 '보류', 그 밖에 적힌 값이 있으면 마지막 값
function summarizeRequests(rows) {
  const byWord = new Map();
  let total = 0;
  for (const row of rows || []) {
    if (!Array.isArray(row)) continue;
    const word = cleanReqWord(row[1] == null ? '' : row[1]);
    if (!REQ_WORD_RE.test(word)) continue;
    const at = toIso(row[0]);
    const note = String(row[2] == null ? '' : row[2]).trim().slice(0, REQ_NOTE_MAX);
    const site = String(row[3] == null ? '' : row[3]).trim().toLowerCase().slice(0, REQ_SITE_MAX);
    const mark = String(row[4] == null ? '' : row[4]).trim().slice(0, 20);
    total += 1;
    let x = byWord.get(word);
    if (!x) { x = { word, count: 0, sites: new Set(), first: '', last: '', marks: [], notes: [] }; byWord.set(word, x); }
    x.count += 1;
    x.sites.add(site);
    if (at && (!x.first || at < x.first)) x.first = at;
    if (at && (!x.last || at > x.last)) x.last = at;
    if (mark) x.marks.push(mark);
    if (note && !BAD_CHARS_RE.test(note)) x.notes.push(note);
  }
  const words = [...byWord.values()].map((x) => {
    const done = x.marks.includes('반영') ? '반영' : x.marks.includes('보류') ? '보류' : (x.marks[x.marks.length - 1] || '');
    const notes = [...new Set(x.notes.slice().reverse())].slice(0, 3); // 최근 메모 3개까지
    return { word: x.word, count: x.count, sites: x.sites.size, first: x.first, last: x.last, done, notes };
  }).sort((a, b) => b.count - a.count || (b.last > a.last ? 1 : b.last < a.last ? -1 : 0) || a.word.localeCompare(b.word));
  return { total, words: words.slice(0, 1000) };
}

// ---------------------------------------------------------------------------
// 학기 배정: 값 다듬기
// ---------------------------------------------------------------------------
// 시트 '학기' 칸 → '5-1' | ''. 관리자가 시트에 3-1을 직접 적어 날짜(3월 1일, 일련번호)로 바뀐 칸도 되돌린다.
function planSetOf(v) {
  if (typeof v === 'number' && Number.isFinite(v)) {
    if (v < 20000 || v > 80000) return '';
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    const s = `${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
    return PLAN_SET_RE.test(s) ? s : '';
  }
  const s = String(v == null ? '' : v).trim().replace(/^'/, '');
  return PLAN_SET_RE.test(s) ? s : '';
}

const cleanPlanWord = (v) => (typeof v === 'string' ? cleanReqWord(v) : '');

// 저장 본문 검사 → { word, set, ko } | { error, field }
function cleanPlanSave(body) {
  const word = cleanPlanWord(body.word);
  if (!REQ_WORD_RE.test(word)) return { error: 'BAD_VALUE', field: 'word' };
  const set = typeof body.set === 'string' ? body.set.trim() : '';
  if (!PLAN_SET_RE.test(set)) return { error: 'BAD_VALUE', field: 'set' };
  const ko = body.ko === undefined || body.ko === null ? '' : body.ko;
  if (typeof ko !== 'string') return { error: 'BAD_VALUE', field: 'ko' };
  const koText = ko.trim().replace(/\s+/g, ' ');
  if (koText.length > PLAN_KO_MAX || BAD_CHARS_RE.test(koText)) return { error: 'BAD_VALUE', field: 'ko' };
  return { word, set, ko: koText };
}

// '배정' 탭 줄들(2행부터) → { plan: Map(단어 → [학기, 뜻]), at, where: Map(단어 → [시트 줄 번호…]), blanks: [빈 줄 번호…] }
// - 같은 단어 줄이 여러 개면 아래 줄이 이긴다. 학기가 잘못 적힌 줄은 쓰지 않는다(그 단어는 기본값).
// - blanks: 다섯 칸이 모두 빈 줄(기본값으로 돌리며 비운 줄). 새 단어를 저장할 때 먼저 채운다.
function readPlanRows(rows) {
  const plan = new Map();
  const where = new Map();
  const blanks = [];
  let at = '';
  (rows || []).forEach((row, i) => {
    const line = i + 2;
    const cells = Array.isArray(row) ? row : [];
    if (cells.every((c) => c === '' || c === null || c === undefined)) { blanks.push(line); return; }
    const word = cleanReqWord(cells[0] == null ? '' : cells[0]);
    if (!REQ_WORD_RE.test(word)) return;
    where.set(word, [...(where.get(word) || []), line]);
    const set = planSetOf(cells[1]);
    if (!set) { plan.delete(word); return; }
    let ko = String(cells[2] == null ? '' : cells[2]).trim().replace(/\s+/g, ' ').slice(0, PLAN_KO_MAX);
    if (BAD_CHARS_RE.test(ko)) ko = '';
    plan.set(word, [set, ko]);
    const t = toIso(cells[3]);
    if (t > at) at = t;
  });
  return { plan, at, where, blanks };
}

// ---------------------------------------------------------------------------
// 저장소: 구글 시트 (또는 시험용 메모리)
// ---------------------------------------------------------------------------
function createMemoryStore() {
  const rows = [];
  const requestRows = []; // '요청' 탭 2행부터
  const planRows = [];    // '배정' 탭 2행부터 (시트처럼 줄 번호 = 자리 + 2)
  return {
    kind: 'memory',
    async append(newRows) { rows.push(...newRows.map((r) => r.slice())); },
    async readRows() { return rows.map((r) => r.slice()); },
    async appendRequests(newRows) { requestRows.push(...newRows.map((r) => r.slice())); },
    async readRequestRows() { return requestRows.map((r) => r.slice()); },
    async readPlanRows() {
      const out = planRows.map((r) => (r ? r.slice() : []));
      while (out.length && out[out.length - 1].every((c) => c === '' || c == null)) out.pop(); // 시트처럼 끝의 빈 줄은 돌려주지 않는다
      return out;
    },
    async updatePlanRow(line, values) { // A~D만 쓴다 (E '메모'는 그대로)
      const i = line - 2;
      while (planRows.length <= i) planRows.push([]);
      const old = planRows[i] || [];
      planRows[i] = [...values.slice(0, 4), ...(old.length > 4 ? old.slice(4) : [])];
    },
    async appendPlanRow(values) {
      let end = planRows.length;
      while (end > 0 && (planRows[end - 1] || []).every((c) => c === '' || c == null)) end -= 1;
      planRows.splice(end, 0, values.slice());
    },
    async clearPlanRows(lines) { lines.forEach((line) => { if (planRows[line - 2]) planRows[line - 2] = []; }); },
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

  // 처음 단어 요청을 쓰거나 읽을 때 한 번: '요청' 탭과 머리글이 없으면 만든다. ('기록' 탭은 건드리지 않는다)
  let requestReady = null;
  const requestRange = (a1) => `'${REQ_TAB}'!${a1}`;
  function ensureRequestTab() {
    if (!requestReady) {
      requestReady = (async () => {
        const sheets = api();
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties.title' });
        const titles = (meta.data.sheets || []).map((s) => s.properties && s.properties.title);
        if (!titles.includes(REQ_TAB)) {
          await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SHEET_ID,
            requestBody: { requests: [{ addSheet: { properties: { title: REQ_TAB, gridProperties: { frozenRowCount: 1 } } } }] },
          });
        }
        const head = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: requestRange(`A1:${REQ_LAST_COL}1`) });
        const first = (head.data.values && head.data.values[0]) || [];
        if (first.length < REQ_HEADER.length) {
          const from = String.fromCharCode(65 + first.length);
          await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID, range: requestRange(`${from}1:${REQ_LAST_COL}1`), valueInputOption: 'RAW',
            requestBody: { values: [REQ_HEADER.slice(first.length)] },
          });
        }
      })().catch((err) => { requestReady = null; throw err; });
    }
    return requestReady;
  }

  // 처음 학기 배정을 읽거나 쓸 때 한 번: '배정' 탭과 머리글이 없으면 만든다. (다른 탭은 건드리지 않는다)
  let planReady = null;
  const planRange = (a1) => `'${PLAN_TAB}'!${a1}`;
  function ensurePlanTab() {
    if (!planReady) {
      planReady = (async () => {
        const sheets = api();
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties.title' });
        const titles = (meta.data.sheets || []).map((s) => s.properties && s.properties.title);
        if (!titles.includes(PLAN_TAB)) {
          await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SHEET_ID,
            requestBody: { requests: [{ addSheet: { properties: { title: PLAN_TAB, gridProperties: { frozenRowCount: 1 } } } }] },
          });
        }
        const head = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: planRange(`A1:${PLAN_LAST_COL}1`) });
        const first = (head.data.values && head.data.values[0]) || [];
        if (first.length < PLAN_HEADER.length) {
          const from = String.fromCharCode(65 + first.length);
          await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID, range: planRange(`${from}1:${PLAN_LAST_COL}1`), valueInputOption: 'RAW',
            requestBody: { values: [PLAN_HEADER.slice(first.length)] },
          });
        }
      })().catch((err) => { planReady = null; throw err; });
    }
    return planReady;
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

    // ---- '요청' 탭 (단어 요청) ----
    async appendRequests(newRows) {
      await ensureRequestTab();
      await api().spreadsheets.values.append({
        spreadsheetId: SHEET_ID, range: requestRange(`A:${REQ_LAST_COL}`), valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
        requestBody: { values: newRows },
      });
    },
    async readRequestRows() {
      await ensureRequestTab();
      const res = await api().spreadsheets.values.get({
        spreadsheetId: SHEET_ID, range: requestRange(`A2:${REQ_LAST_COL}`),
        valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'FORMATTED_STRING',
      });
      return res.data.values || [];
    },

    // ---- '배정' 탭 (학기 배정 고친 값) ----
    async readPlanRows() {
      await ensurePlanTab();
      // SERIAL_NUMBER: 관리자가 시트에 직접 적은 3-1이 날짜로 바뀌었으면 숫자로 받아 되돌린다(planSetOf)
      const res = await api().spreadsheets.values.get({
        spreadsheetId: SHEET_ID, range: planRange(`A2:${PLAN_LAST_COL}`),
        valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER',
      });
      return res.data.values || [];
    },
    async updatePlanRow(line, values) { // A~D만 쓴다 (E '메모'는 그대로)
      await ensurePlanTab();
      await api().spreadsheets.values.update({
        spreadsheetId: SHEET_ID, range: planRange(`A${line}:D${line}`), valueInputOption: 'RAW',
        requestBody: { values: [values.slice(0, 4)] },
      });
    },
    async appendPlanRow(values) {
      await ensurePlanTab();
      await api().spreadsheets.values.append({
        spreadsheetId: SHEET_ID, range: planRange(`A:${PLAN_LAST_COL}`), valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [values.slice(0, 4)] },
      });
    },
    async clearPlanRows(lines) { // 그 줄의 다섯 칸을 비운다(줄은 남겨 두고, 다음 새 단어가 채운다)
      await ensurePlanTab();
      await api().spreadsheets.values.batchClear({
        spreadsheetId: SHEET_ID,
        requestBody: { ranges: lines.map((line) => planRange(`A${line}:${PLAN_LAST_COL}${line}`)) },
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

// ---- 학기 배정 읽기 캐시 (1분, 고치면 바로 갱신) ----
let planCache = null;   // { loaded, plan: Map(단어 → [학기, 뜻]), at }
let planReading = null; // 동시에 여러 요청이 와도 시트는 한 번만 읽는다
let planVersion = 0;    // 고칠 때마다 1씩: 고치기 전에 시작한 읽기가 새 캐시를 옛 값으로 덮지 않게
let planFail = null;    // { at, err } 마지막 읽기 실패: PLAN_RETRY_MS 동안은 시트를 다시 읽지 않는다(누구나 부르는 GET이 실패한 시트를 거듭 읽지 않게)
async function getPlan() {
  if (planCache && Date.now() - planCache.loaded < PLAN_CACHE_MS) return planCache;
  if (planFail && Date.now() - planFail.at < PLAN_RETRY_MS) {
    if (planCache) return planCache; // 읽기에 실패했으면 잠깐 옛 값을 준다
    throw planFail.err;
  }
  if (!planReading) {
    const version = planVersion;
    planReading = store.readPlanRows()
      .then((rows) => {
        const { plan, at } = readPlanRows(rows);
        const fresh = { loaded: Date.now(), plan, at };
        planFail = null;
        if (version === planVersion) planCache = fresh;
        return fresh;
      })
      .catch((err) => {
        planFail = { at: Date.now(), err };
        if (planCache) return planCache;
        throw err;
      })
      .finally(() => { planReading = null; });
  }
  return planReading;
}

// 고치기 한 건 (쓰기 줄 안에서 한 번에 하나씩): 시트를 새로 읽어 그 단어 줄을 찾고 → 덮어쓰기 / 빈 줄 채우기 / 붙이기, 또는 비우기
// 관리자가 시트에서 줄을 지우거나 옮겼어도 줄 번호가 어긋나지 않게 고칠 때마다 다시 읽는다(고치기는 드물다).
async function writePlan(item) {
  const info = readPlanRows(await store.readPlanRows());
  const lines = info.where.get(item.word) || [];
  let removed = 0;
  if (item.op === 'save') {
    const values = [item.word, item.set, item.ko, kstText(Date.now())];
    if (lines.length) await store.updatePlanRow(lines[lines.length - 1], values); // 같은 단어 줄(여러 개면 이기는 아래 줄)을 덮어쓴다
    else if (info.blanks.length) await store.updatePlanRow(info.blanks[0], values);
    else await store.appendPlanRow(values);
    info.plan.set(item.word, [item.set, item.ko]);
    const now = kstIso(Date.now());
    if (now > info.at) info.at = now;
  } else {
    if (lines.length) await store.clearPlanRows(lines);
    removed = lines.length;
    info.plan.delete(item.word);
  }
  planVersion += 1;
  planFail = null;
  planCache = { loaded: Date.now(), plan: info.plan, at: info.at };
  return { removed, at: info.at };
}

// ---- 쓰기: 들어온 기록을 모아 한 번에 시트에 붙인다 ----
// 단어 요청 줄('요청' 탭)과 학기 배정 고치기('배정' 탭)도 같은 줄을 1.1초 간격으로 거친다(서비스 계정 하나가 쓰기 한도를 함께 쓴다).
// 한 번에는 같은 종류(기록 / 요청)끼리만 묶어 쓰고, 배정 고치기는 한 건씩 쓴다.
const waiting = [];   // [{ kind:'record', record, … }] | [{ kind:'request', rows, … }] | [{ kind:'plan', op:'save'|'reset', word, set, ko, … }]
let writing = null;
let lastWrite = 0;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

function enqueue(item) {
  return new Promise((resolve, reject) => {
    waiting.push({ ...item, resolve, reject });
    if (!writing) writing = writeLoop().finally(() => { writing = null; });
  });
}
function saveRecord(record) {
  return enqueue({ kind: 'record', record });
}
function saveRequestRows(rows) {
  return enqueue({ kind: 'request', rows });
}
async function writeLoop() {
  while (waiting.length) {
    const gap = lastWrite + WRITE_GAP_MS - Date.now();
    if (gap > 0) await sleep(gap);
    const kind = waiting[0].kind;
    let n = 0;
    if (kind === 'plan') n = 1;
    else while (n < waiting.length && n < 500 && waiting[n].kind === kind) n += 1;
    const batch = waiting.splice(0, n);
    try {
      if (kind === 'plan') {
        batch[0].resolve(await writePlan(batch[0])); // { removed, at }
      } else if (kind === 'request') {
        await store.appendRequests(batch.flatMap((b) => b.rows));
        batch.forEach((b) => b.resolve());
      } else {
        await store.append(batch.map((b) => toRow(b.record)));
        if (cache) cache.records.push(...batch.map((b) => b.record)); // 방금 쓴 줄은 캐시에도 바로 넣는다
        batch.forEach((b) => b.resolve());
      }
    } catch (err) {
      batch.forEach((b) => b.reject(err));
    }
    lastWrite = Date.now();
  }
}

// ---- 단어 요청: 하루 한도와 같은 사이트·같은 단어 거르기 (메모리에만, 한국 시간 날짜가 바뀌면 비운다) ----
// 서버가 다시 켜지면(Cloud Run이 잠들었다 깨면) 처음부터 센다.
// perIp: 같은 인터넷(IP) 하루 단어 수. 한 곳이 서버 전체 하루 한도를 혼자 다 쓰지 못하게 한다.
//        IP는 그대로 두지 않고 해시 앞부분만 열쇠로 쓴다(시트·로그에 남기지 않음).
let reqDay = { day: '', count: 0, seen: new Set(), perIp: new Map() }; // seen: '사이트|단어'
function requestDay() {
  const day = kstText(Date.now()).slice(0, 10);
  if (reqDay.day !== day) reqDay = { day, count: 0, seen: new Set(), perIp: new Map() };
  return reqDay;
}
const ipKey = (ip) => crypto.createHash('sha256').update(String(ip)).digest('base64').slice(0, 16);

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
const requestHits = new Map(); // ip → { start, count }  단어 요청 (메모리에만, 1분 창)
const planHits = new Map();    // ip → { start, count }  학기 배정 고치기 (메모리에만, 1분 창)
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
  for (const [ip, h] of requestHits) if (now - h.start >= 60 * 1000) requestHits.delete(ip);
  for (const [ip, h] of planHits) if (now - h.start >= 60 * 1000) planHits.delete(ip);
}, 60 * 1000).unref();

function sameCode(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// POST 본문으로 받은 교사 코드 확인. 기록 읽기(/api/records)와 같은 잠금(badCodes)을 쓴다.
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
// 단어 요청 (교사 화면 "단어 목록" → 원본 관리자)
// ---------------------------------------------------------------------------
const requestBody = express.text({ type: () => true, limit: REQ_BODY_LIMIT });

// 단어 요청 받기. 교사 코드 없이 누구나 보낼 수 있으므로 빈도·하루 한도(IP별·서버 전체)로 막는다. 단어마다 '요청' 탭에 한 줄.
app.post('/api/word-requests', requestBody, async (req, res) => {
  const ip = clientIp(req);
  if (bump(requestHits, ip, 60 * 1000) > REQ_PER_MIN) {
    res.set('Retry-After', '60');
    return res.status(429).json({ ok: false, error: 'TOO_MANY', scope: 'ip' });
  }
  const body = jsonBody(req);
  if (!body) return res.status(400).json({ ok: false, error: 'BAD_JSON' });
  const { words, note, site, error, ...detail } = cleanWordRequest(body);
  if (error) return res.status(400).json({ ok: false, error, ...detail });
  const day = requestDay();
  const fresh = words.filter((w) => !day.seen.has(`${site}|${w}`));
  const duplicate = words.filter((w) => !fresh.includes(w));
  if (!fresh.length) return res.json({ ok: true, saved: [], duplicate });
  const key = ipKey(ip);
  const ipUsed = day.perIp.get(key) || 0;
  if (ipUsed + fresh.length > REQ_IP_DAY_MAX) {
    return res.status(429).json({ ok: false, error: 'TOO_MANY', scope: 'ip-day' });
  }
  if (day.count + fresh.length > REQ_DAY_MAX) {
    return res.status(429).json({ ok: false, error: 'TOO_MANY', scope: 'day' });
  }
  // 먼저 세어 두고(동시에 온 요청이 한도를 넘지 않게), 쓰기에 실패하면 되돌린다
  day.count += fresh.length;
  day.perIp.set(key, ipUsed + fresh.length);
  fresh.forEach((w) => day.seen.add(`${site}|${w}`));
  const at = kstText(Date.now());
  try {
    await saveRequestRows(fresh.map((w) => [at, w, note, site, '']));
    return res.json({ ok: true, saved: fresh, duplicate });
  } catch (err) {
    if (reqDay === day) {
      day.count = Math.max(0, day.count - fresh.length);
      day.perIp.set(key, Math.max(0, (day.perIp.get(key) || 0) - fresh.length));
      fresh.forEach((w) => day.seen.delete(`${site}|${w}`));
    }
    logError('word-requests', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 받은 요청 모아 보기 (교사 코드 필요 — 원본 관리자용)
app.post('/api/word-requests/list', requestBody, async (req, res) => {
  const body = jsonBody(req);
  if (!body) return res.status(400).json({ ok: false, error: 'BAD_JSON' });
  if (!teacherOk(req, res, body.code)) return undefined;
  try {
    const { total, words } = summarizeRequests(await store.readRequestRows());
    return res.json({ ok: true, total, words });
  } catch (err) {
    logError('word-requests-list', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// ---------------------------------------------------------------------------
// 학기 배정 고치기 (교사 화면 "단어 목록" — 읽기는 누구나, 고치기는 원본 관리자)
// ---------------------------------------------------------------------------
// 고친 값 목록. 기본값(data/word-plan-2022.js)은 화면이 가지고 있고, 여기서는 시트 '배정' 탭에 적힌 고친 값만 준다.
app.get('/api/word-plan', async (req, res) => {
  try {
    const { plan, at } = await getPlan();
    return res.json({ ok: true, plan: Object.fromEntries(plan), at });
  } catch (err) {
    logError('word-plan', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 같은 IP 분당 PLAN_PER_MIN번 (저장·기본값으로를 함께 센다). 통과하면 true, 아니면 응답을 보내고 false
function planRateOk(req, res) {
  if (bump(planHits, clientIp(req), 60 * 1000) <= PLAN_PER_MIN) return true;
  res.set('Retry-After', '60');
  res.status(429).json({ ok: false, error: 'TOO_MANY', scope: 'ip' });
  return false;
}

// 고치기: 단어 하나에 한 줄. 같은 단어 줄이 있으면 덮어쓴다. 뜻이 ''이면 기본 뜻을 그대로 쓴다는 뜻.
app.post('/api/word-plan/save', requestBody, async (req, res) => {
  if (!planRateOk(req, res)) return undefined;
  const body = jsonBody(req);
  if (!body) return res.status(400).json({ ok: false, error: 'BAD_JSON' });
  if (!teacherOk(req, res, body.code)) return undefined;
  const { word, set, ko, error, field } = cleanPlanSave(body);
  if (error) return res.status(400).json({ ok: false, error, field });
  try {
    const done = await enqueue({ kind: 'plan', op: 'save', word, set, ko });
    return res.json({ ok: true, word, set, ko, at: done.at });
  } catch (err) {
    logError('word-plan-save', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
  }
});

// 기본값으로: 그 단어의 고친 줄을 모두 비운다 → 화면은 data/word-plan-2022.js의 값을 쓴다.
app.post('/api/word-plan/reset', requestBody, async (req, res) => {
  if (!planRateOk(req, res)) return undefined;
  const body = jsonBody(req);
  if (!body) return res.status(400).json({ ok: false, error: 'BAD_JSON' });
  if (!teacherOk(req, res, body.code)) return undefined;
  const word = cleanPlanWord(body.word);
  if (!REQ_WORD_RE.test(word)) return res.status(400).json({ ok: false, error: 'BAD_VALUE', field: 'word' });
  try {
    const done = await enqueue({ kind: 'plan', op: 'reset', word });
    return res.json({ ok: true, word, removed: done.removed, at: done.at });
  } catch (err) {
    logError('word-plan-reset', err);
    return res.status(500).json({ ok: false, error: errorCode(err) });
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

module.exports = { app, cleanRecord, toRow, fromRow, progressOf, rankOf, cleanWordRequest, summarizeRequests, cleanPlanSave, readPlanRows, planSetOf };
