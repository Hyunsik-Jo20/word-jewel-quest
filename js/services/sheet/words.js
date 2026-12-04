// 선생님 추가 단어 — 기록 서버의 단어 API 부르기 + 입력 규칙 (spec-teacher-words 3.2, 6장, 11.1)
// - 서버 주소는 js/lib/records.js(FunEngRecords.url())에서만 얻는다. 체험 모드·사이트 잠금이면 부르지 않는다.
// - 교사 코드는 로그인 상태(sessionStorage 'funeng.session')에서 꺼내 POST 본문으로 보낸다. 주소에는 싣지 않는다.
// - 본문은 text/plain의 JSON 글자(CORS 사전 요청 없는 단순 요청). 기록 보내기와 같은 방식.
// - 돌려주는 값은 서버 JSON 그대로({ ok:false, error }도 그대로). 연결 실패는 Error(code 'NETWORK'|'BAD_RESPONSE'|'DISABLED').
// - 입력 규칙(영어·뜻·이모지·금지어)은 server/aistudio/server.js와 같다. 화면은 미리 알려 주기만 하고, 최종 검사는 서버가 한다.

import { rec } from './settings.js';
import { readSession } from './session.js';

const TIMEOUT = 20000; // 서버가 잠들어 있다 깨어날 때(콜드 스타트)를 생각해 넉넉히

export const SET_RE = /^[1-6]-[12]$/;
export const EN_RE = /^[a-z]{2,12}$/;
export const KO_MAX = 10;
export const SOURCE_MAX = 60;
const BAD_CHARS_RE = /[<>\u0000-\u001f\u007f]/;

// 짧은 금지어 목록 (server.js와 같게. 전부 막을 수는 없고, 최종 확인은 선생님이 한다)
const BAN_EN_EXACT = ['fuck', 'fucker', 'fucking', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'cock', 'pussy', 'cunt',
  'slut', 'whore', 'porn', 'porno', 'sex', 'sexy', 'nude', 'naked', 'penis', 'vagina', 'boob', 'boobs', 'crap', 'piss',
  'fag', 'faggot', 'nigger', 'nigga', 'retard', 'damn', 'wtf', 'stfu'];
const BAN_EN_PART = ['fuck', 'shit', 'bitch', 'cunt', 'porn', 'nigg', 'whore', 'slut', 'faggot'];
const BAN_KO_PART = ['씨발', '시발', '씨바', '씨빨', 'ㅅㅂ', 'ㅆㅂ', '병신', '븅신', '빙신', 'ㅂㅅ', '개새', '좆', '존나', '졸라',
  '지랄', '염병', '미친놈', '미친년', '썅', '니미', '느금', '엠창', '닥쳐', '섹스', '야동', '창녀', '개년', '개놈', '애미', '애비'];

// 소리가 같은 단어 (듣고 쓰기는 들은 대로 쓰는 게임이라, 같은 학기에 함께 있으면 답을 알 수 없다. listen/similar.js 머리 주석)
const HOMOPHONES = [
  ['son', 'sun'], ['flour', 'flower'], ['see', 'sea'], ['meet', 'meat'], ['write', 'right'], ['two', 'too', 'to'],
  ['hear', 'here'], ['know', 'no'], ['one', 'won'], ['blue', 'blew'], ['pair', 'pear'], ['night', 'knight'],
  ['week', 'weak'], ['eight', 'ate'], ['road', 'rode'], ['bear', 'bare'], ['hole', 'whole'], ['deer', 'dear'],
  ['tail', 'tale'], ['sail', 'sale'], ['mail', 'male'], ['wood', 'would'], ['buy', 'by', 'bye'], ['for', 'four'],
  ['ant', 'aunt'], ['hour', 'our'], ['new', 'knew'], ['not', 'knot'], ['plane', 'plain'], ['rain', 'reign'],
  ['sew', 'so', 'sow'], ['wait', 'weight'], ['wear', 'where'], ['which', 'witch'], ['peace', 'piece'],
  ['cent', 'scent', 'sent'], ['flu', 'flew'], ['knows', 'nose'], ['steal', 'steel'], ['whale', 'wail'],
];

// 그림 출처 고르기 (spec 5.2). 저장할 때는 '종류: 자세히' 한 줄(60자 이하)로 만든다.
export const SOURCE_KINDS = [
  { id: 'self', label: '직접 그림', help: '내가 직접 그리거나 찍었어요' },
  { id: 'ai', label: 'AI 도구', help: 'AI 도구로 만들었어요 (도구 이름)' },
  { id: 'free', label: '무료 그림', help: '무료 그림 사이트 (주소·라이선스)' },
  { id: 'etc', label: '기타', help: '기타 (자세히 적기)' },
];

// ---- 상태 ----

// 'demo': 서버 주소 없음(체험 모드) / 'locked': 사이트 주소가 RECORD_SITE와 달라 잠금 / 'server': 서버를 쓸 수 있음
export function mode() {
  const r = rec();
  if (r.url()) return 'server';
  return typeof r.locked === 'function' && r.locked() ? 'locked' : 'demo';
}

// 원본에 단어를 제안하는 구글 폼 주소 (config.js WORD_REQUEST_URL, https 주소만. 비면 '')
export function requestUrl() {
  const c = (typeof window !== 'undefined' && window.FUNENG_CONFIG) || {};
  const u = String(c.WORD_REQUEST_URL ?? '').trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
}

function teacherCode() {
  const s = readSession();
  return s && s.role === 'teacher' && typeof s.code === 'string' ? s.code : '';
}

function fail(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

async function post(path, payload) {
  const base = rec().url();
  if (!base) throw fail('DISABLED');
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT) : 0;
  let res;
  try {
    res = await fetch(base + path, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, code: teacherCode() }),
      signal: ctrl ? ctrl.signal : undefined,
    });
  } catch {
    throw fail('NETWORK');
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!data || typeof data !== 'object') throw fail(res.status === 413 ? 'TOO_LARGE' : 'BAD_RESPONSE');
  return data;
}

// 서버가 단어 API를 아는지 (/api/health의 features). { words: true|false }
async function features() {
  const data = await rec().get('/api/health', {}, { timeout: TIMEOUT });
  return { words: Array.isArray(data.features) && data.features.includes('words') };
}

const list = (set) => post('/api/words/list', { set: set || '' });
const save = (word) => post('/api/words/save', { word });
const remove = (id) => post('/api/words/delete', { id });

// ---- 입력 규칙 ----

// 영어: 앞뒤 빈칸을 지우고 소문자로
export const cleanEn = (v) => String(v ?? '').trim().toLowerCase();

export function isOneEmoji(s) {
  if (s === '') return true;
  if (s.length > 16 || BAD_CHARS_RE.test(s) || /[A-Za-z0-9가-힣\s]/.test(s)) return false;
  if (!/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(s)) return false;
  if (typeof Intl === 'object' && typeof Intl.Segmenter === 'function') {
    return [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length === 1;
  }
  return true;
}

export const hasBadChars = (s) => BAD_CHARS_RE.test(String(s ?? ''));

export function hasBanned(en, texts = []) {
  if (en && (BAN_EN_EXACT.includes(en) || BAN_EN_PART.some((w) => en.includes(w)))) return true;
  return texts.some((t) => {
    const flat = String(t || '').toLowerCase().replace(/\s+/g, '');
    if (BAN_KO_PART.some((w) => flat.includes(w)) || BAN_EN_PART.some((w) => flat.includes(w))) return true;
    return String(t || '').toLowerCase().split(/[^a-z]+/).some((w) => w && BAN_EN_EXACT.includes(w));
  });
}

// 그 단어와 소리가 같은 단어들 (자기 자신 빼고)
export function homophonesOf(en) {
  const group = HOMOPHONES.find((g) => g.includes(en));
  return group ? group.filter((w) => w !== en) : [];
}

// 출처 고르기 + 자세히 → 저장할 한 줄
export function sourceText(kindId, detail) {
  const kind = SOURCE_KINDS.find((k) => k.id === kindId);
  const d = String(detail ?? '').trim();
  if (!kind) return d;
  if (kind.id === 'etc') return d;
  return d ? `${kind.label}: ${d}` : kind.label;
}

// 저장된 한 줄 → { kind, detail } (빈 글자면 kind '' = 아직 고르지 않음, 모르는 모양이면 '기타')
export function parseSource(text) {
  const s = String(text ?? '').trim();
  if (!s) return { kind: '', detail: '' };
  for (const k of SOURCE_KINDS) {
    if (k.id === 'etc') continue;
    if (s === k.label) return { kind: k.id, detail: '' };
    if (s.startsWith(`${k.label}: `)) return { kind: k.id, detail: s.slice(k.label.length + 2) };
  }
  return { kind: 'etc', detail: s };
}

export const words = Object.freeze({
  mode,
  requestUrl,
  features,
  list,
  save,
  remove,
});
