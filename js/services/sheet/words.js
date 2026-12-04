// 단어 요청 — 교사 화면 "단어 목록"(#/words)에서 원본 관리자에게 영어 단어를 보내고, 받은 요청을 본다.
// - 보내는 곳: config.js의 WORD_REQUEST_URL(원본 기록 서버). 복제한 학교도 이 값을 그대로 두면 원본으로 간다.
//   RECORD_SITE 잠금은 학생 기록용이라 여기에는 쓰지 않는다(체험 모드에서도 보낼 수 있다).
// - 보내는 것: 영어 단어·메모·사이트 주소뿐. 학생 정보·교사 코드는 싣지 않는다. 그림은 보내지 않는다.
// - 받은 요청 보기는 교사 코드가 필요하다. 이 사이트의 기록 서버(RECORD_URL)가 요청 서버와 같을 때만 코드를 보낸다
//   (복제한 학교의 교사 코드가 원본 서버로 가지 않게).
// - 본문은 text/plain의 JSON 글자(CORS 사전 요청 없는 단순 요청). 기록 보내기와 같은 방식.
// - 돌려주는 값은 서버 JSON 그대로({ ok:false, error }도 그대로). 연결 실패는 Error(code 'NETWORK'|'BAD_RESPONSE'|'DISABLED'|'TOO_LARGE').
// - 입력 규칙(영어 단어·메모·금지어)은 server/aistudio/server.js와 같다. 화면은 미리 알려 주기만 하고, 최종 검사는 서버가 한다.
// - 학기 배정: 원본 서버(WORD_REQUEST_URL)의 GET /api/word-plan으로 원본 관리자가 고친 값을 읽는다(누구나, 3초 제한, 실패하면 null 대신
//   { ok:false }). 고치기(save·reset)는 받은 요청 보기와 같은 조건(canSeeRequests)일 때만 교사 코드를 POST 본문에 실어 보낸다.

import { rec } from './settings.js';
import { readSession } from './session.js';

const TIMEOUT = 20000; // 서버가 잠들어 있다 깨어날 때(콜드 스타트)를 생각해 넉넉히
const PLAN_TIMEOUT = 3000; // 고친 배정 읽기: 늦으면 기본 배정으로 그린다
const REQUESTED_KEY = 'funeng.requested'; // 이 기기에서 이미 요청한 영어 단어 (이중 전송 막기)
const REQUESTED_MAX = 1000;

export const WORD_RE = /^[a-z][a-z' -]{0,23}$/;
export const MAX_WORDS = 20;
export const NOTE_MAX = 60;
export const PLAN_SET_RE = /^[3-6]-[12]$/; // 학기 배정: 3-1 ~ 6-2
export const PLAN_KO_MAX = 20;             // 학기 배정 뜻 글자 수 ('' = 기본 뜻 그대로)
const BAD_CHARS_RE = /[<>\u0000-\u001f\u007f]/;

// 짧은 금지어 목록 (server.js와 같게. 전부 막을 수는 없고, 최종 확인은 원본 관리자가 한다)
const BAN_EN_EXACT = ['fuck', 'fucker', 'fucking', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'cock', 'pussy', 'cunt',
  'slut', 'whore', 'porn', 'porno', 'sex', 'sexy', 'nude', 'naked', 'penis', 'vagina', 'boob', 'boobs', 'crap', 'piss',
  'fag', 'faggot', 'nigger', 'nigga', 'retard', 'damn', 'wtf', 'stfu'];
const BAN_EN_PART = ['fuck', 'shit', 'bitch', 'cunt', 'porn', 'nigg', 'whore', 'slut', 'faggot'];

// ---- 주소 ----

// 끝의 / 와 실수로 붙인 /api 는 지운다. http(s) 주소가 아니면 ''
function normalizeUrl(value) {
  let u = String(value ?? '').trim().replace(/^["']|["']$/g, '');
  u = u.replace(/\/+$/, '').replace(/\/api(\/health)?$/i, '').replace(/\/+$/, '');
  return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
}

// 단어 요청을 받는 원본 서버 주소 (config.js WORD_REQUEST_URL). 비면 '' = 요청 기능 꺼짐
export function requestUrl() {
  const c = (typeof window !== 'undefined' && window.FUNENG_CONFIG) || {};
  return normalizeUrl(c.WORD_REQUEST_URL);
}

function teacherCode() {
  const s = readSession();
  return s && s.role === 'teacher' && typeof s.code === 'string' ? s.code : '';
}

// 받은 요청 보기를 열어도 되는지: 요청 서버 = 이 사이트의 기록 서버이고, 그 서버로 확인한 교사 코드가 있을 때
export function canSeeRequests() {
  const base = requestUrl();
  if (!base || !teacherCode()) return false;
  return normalizeUrl(rec().url()).toLowerCase() === base.toLowerCase();
}

// 요청에 적을 이 사이트 주소 (예: 'teacher.github.io/fun-english/'). 서버 규칙에 맞는 글자만, 100자까지
export function siteText() {
  try {
    const loc = window.location;
    return `${loc.host}${loc.pathname}`.toLowerCase().replace(/index\.html$/, '')
      .replace(/[^a-z0-9.\-/:_~%]/g, '').slice(0, 100);
  } catch {
    return '';
  }
}

// ---- 보내기 ----

function fail(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

async function post(path, payload) {
  const base = requestUrl();
  if (!base) throw fail('DISABLED');
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT) : 0;
  let res;
  try {
    res = await fetch(base + path, {
      method: 'POST',
      cache: 'no-store',
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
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

// 단어 요청 보내기 → { ok:true, saved:[…], duplicate:[…] } | { ok:false, error, … }
const send = ({ words, note }) => post('/api/word-requests', { words, note: note || '', site: siteText() });

// 받은 요청 모아 보기 (원본 관리자) → { ok:true, total, words:[…] } | { ok:false, error:'BAD_CODE' … }
function listRequests() {
  if (!canSeeRequests()) return Promise.resolve({ ok: false, error: 'BAD_CODE' });
  return post('/api/word-requests/list', { code: teacherCode() });
}

// ---- 학기 배정 (원본 서버 '배정' 탭의 고친 값) ----

// 고친 배정 읽기 → { ok:true, plan: Map(단어 → [학기, 뜻]), at } | { ok:false, error:'DISABLED'|'NOT_FOUND'|'NETWORK'|'BAD_RESPONSE' }
// 서버 값은 믿지 않고 학기·단어·뜻을 다시 걸러 담는다.
async function loadPlan() {
  const base = requestUrl();
  if (!base) return { ok: false, error: 'DISABLED' };
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), PLAN_TIMEOUT) : 0;
  try {
    const res = await fetch(`${base}/api/word-plan`, { cache: 'no-store', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined });
    if (res.status === 404) return { ok: false, error: 'NOT_FOUND' };
    const data = await res.json().catch(() => null);
    if (!data || data.ok !== true || !data.plan || typeof data.plan !== 'object' || Array.isArray(data.plan)) {
      return { ok: false, error: (data && typeof data.error === 'string' && data.error) || 'BAD_RESPONSE' };
    }
    const plan = new Map();
    for (const [word, v] of Object.entries(data.plan)) {
      if (!WORD_RE.test(word) || !Array.isArray(v) || !PLAN_SET_RE.test(String(v[0]))) continue;
      const ko = typeof v[1] === 'string' ? v[1].trim().slice(0, PLAN_KO_MAX) : '';
      plan.set(word, [String(v[0]), hasBadChars(ko) ? '' : ko]);
    }
    return { ok: true, plan, at: typeof data.at === 'string' ? data.at : '' };
  } catch {
    return { ok: false, error: 'NETWORK' };
  } finally {
    clearTimeout(timer);
  }
}

// 학기 배정 고치기 (원본 관리자) → { ok:true, word, set, ko, at } | { ok:false, error … }
function savePlan({ word, set, ko }) {
  if (!canSeeRequests()) return Promise.resolve({ ok: false, error: 'BAD_CODE' });
  return post('/api/word-plan/save', { code: teacherCode(), word, set, ko: ko || '' });
}

// 기본값으로 (그 단어의 고친 값 지우기) → { ok:true, word, removed } | { ok:false, error … }
function resetPlan(word) {
  if (!canSeeRequests()) return Promise.resolve({ ok: false, error: 'BAD_CODE' });
  return post('/api/word-plan/reset', { code: teacherCode(), word });
}

// ---- 이 기기에서 이미 요청한 단어 (localStorage. 못 쓰면 이 화면이 열려 있는 동안만 기억) ----

let memoryRequested = [];

export function readRequested() {
  try {
    const raw = window.localStorage.getItem(REQUESTED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (Array.isArray(list)) return new Set(list.filter((w) => typeof w === 'string'));
  } catch { /* 아래로 */ }
  return new Set(memoryRequested);
}

export function addRequested(words) {
  const all = [...readRequested(), ...words.filter((w) => typeof w === 'string')];
  const list = [...new Set(all)].slice(-REQUESTED_MAX);
  memoryRequested = list;
  try {
    window.localStorage.setItem(REQUESTED_KEY, JSON.stringify(list));
  } catch { /* 메모리에만 기억 */ }
}

// ---- 입력 규칙 ----

// 영어 단어 하나: 앞뒤 빈칸을 지우고, 가운데 빈칸은 한 칸으로, 소문자로
export const cleanWord = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

export function isBannedWord(word) {
  return word.split(/[^a-z]+/).some((w) => w && BAN_EN_EXACT.includes(w))
    || BAN_EN_PART.some((w) => word.replace(/[^a-z]/g, '').includes(w));
}

export const hasBadChars = (s) => BAD_CHARS_RE.test(String(s ?? ''));

export const words = Object.freeze({
  requestUrl,
  canSeeRequests,
  canEditPlan: canSeeRequests, // 학기 배정 고치기도 받은 요청 보기와 같은 조건(원본 사이트 + 교사 코드)
  send,
  listRequests,
  loadPlan,
  savePlan,
  resetPlan,
  readRequested,
  addRequested,
});
