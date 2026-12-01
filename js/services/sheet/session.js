// 로그인 상태와 마지막 선택.
// - 로그인 상태: sessionStorage 'funeng.session' (탭을 닫으면 사라짐)
//   학생 { role:'student', userId:'4-2-07', grade:4, cls:2, num:7 } / 교사 { role:'teacher', code }
// - 학생의 마지막 학년·반·번호: localStorage 'funeng.lastStudent' (다음에 미리 골라 둔다)
// 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서는 메모리에만 기억한다.

const SESSION_KEY = 'funeng.session';
const LAST_KEY = 'funeng.lastStudent';

let memorySession = null;
let memoryLast = null;

export function readSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? value : null;
  } catch {
    return memorySession;
  }
}

export function writeSession(session) {
  memorySession = session;
  try {
    if (session) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* 메모리에만 기억 */
  }
}

export function readLastStudent() {
  try {
    const raw = window.localStorage.getItem(LAST_KEY);
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? value : null;
  } catch {
    return memoryLast;
  }
}

export function writeLastStudent(value) {
  memoryLast = value;
  try {
    window.localStorage.setItem(LAST_KEY, JSON.stringify(value));
  } catch {
    /* 메모리에만 기억 */
  }
}

// 교사 로그인 때 받은 기록을 대시보드가 곧바로 다시 쓰도록 잠깐 들고 있는다 (같은 요청을 두 번 하지 않게)
let primed = null; // { code, records, at }
const PRIMED_MS = 20 * 1000;

export function primeRecords(code, records) {
  primed = { code, records, at: Date.now() };
}

export function takePrimedRecords(code) {
  const p = primed;
  primed = null;
  return p && p.code === code && Date.now() - p.at < PRIMED_MS ? p.records : null;
}
