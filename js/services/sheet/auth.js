// 로그인 (spec 14장).
// - 학생: 학년·반·번호만 고른다. 비밀번호·이름 없음. 학생 ID = '4-2-07'.
// - 교사: 교사 코드 1개. 기록 서버(RECORD_URL)가 있으면 서버에 코드를 확인하고, 없으면 체험 모드로 들어간다.
// - 모든 함수는 Promise를 돌려준다.
// AuthResult = { ok: true, user, notice? } | { ok: false, code: 'EMPTY' | 'BAD_CODE' | 'NETWORK' | 'TOO_MANY' | 'NOT_CONFIGURED' | 'SHEET_ERROR' | 'UNKNOWN' }

import { rec, getSettings, isDemo, studentUser, teacherUser } from './settings.js';
import { readSession, writeSession, readLastStudent, writeLastStudent, primeRecords } from './session.js';

const TEACHER_TIMEOUT = 20000; // 서버가 잠들어 있다 깨어날 때(콜드 스타트)를 생각해 넉넉히
const SERVER_ERRORS = ['BAD_CODE', 'TOO_MANY', 'NOT_CONFIGURED', 'SHEET_ERROR'];

async function getCurrentUser() {
  const session = readSession();
  if (!session) return null;
  if (session.role === 'student') return studentUser(session.userId);
  if (session.role === 'teacher' && typeof session.code === 'string') {
    // 체험 모드에서 들어온 뒤 서버 주소를 넣었다면 다시 로그인해야 한다
    if (!isDemo() && !session.code) return null;
    return teacherUser();
  }
  return null; // 예전 모양의 로그인(구글·아이디)은 다시 로그인
}

// 고를 수 있는 값인지 (config.js의 학년·반·번호 범위)
function inRange({ grade, cls, num }) {
  const { grades, maxClass, maxNumber } = getSettings();
  const g = Number(grade);
  const c = Number(cls);
  const n = Number(num);
  return grades.includes(g) && Number.isInteger(c) && c >= 1 && c <= maxClass
    && Number.isInteger(n) && n >= 1 && n <= maxNumber;
}

async function signInStudent({ grade, cls, num } = {}) {
  if (!grade || !cls || !num) return { ok: false, code: 'EMPTY' };
  if (!inRange({ grade, cls, num })) return { ok: false, code: 'UNKNOWN' };
  const id = rec().makeStudentId(grade, cls, num);
  const user = studentUser(id);
  if (!user) return { ok: false, code: 'UNKNOWN' };
  writeSession({ role: 'student', userId: user.id, grade: user.grade, cls: user.cls, num: user.num });
  writeLastStudent({ grade: user.grade, cls: user.cls, num: user.num });
  return { ok: true, user };
}

// 로그인 화면이 쓰는 값: 고를 수 있는 학년·반·번호, 마지막 선택, 체험 모드인지
function getLoginOptions() {
  const { grades, maxClass, maxNumber, schoolName } = getSettings();
  return { grades, maxClass, maxNumber, schoolName, demo: isDemo(), last: getLastStudent() };
}

// 로그인 화면에 미리 골라 둘 값 (고를 수 없는 값이면 비운다)
function getLastStudent() {
  const last = readLastStudent();
  if (!last) return null;
  const { grades, maxClass, maxNumber } = getSettings();
  return {
    grade: grades.includes(Number(last.grade)) ? Number(last.grade) : null,
    cls: Number(last.cls) >= 1 && Number(last.cls) <= maxClass ? Number(last.cls) : null,
    num: Number(last.num) >= 1 && Number(last.num) <= maxNumber ? Number(last.num) : null,
  };
}

async function signInTeacher({ code } = {}) {
  const value = typeof code === 'string' ? code.trim() : '';
  if (!value) return { ok: false, code: 'EMPTY' };

  if (isDemo()) {
    writeSession({ role: 'teacher', code: '' });
    return { ok: true, user: teacherUser(), notice: '체험 모드라 예시 데이터로 들어가요.' };
  }

  let data;
  try {
    data = await rec().get('/api/records', { code: value }, { timeout: TEACHER_TIMEOUT });
  } catch {
    return { ok: false, code: 'NETWORK' };
  }
  if (!data.ok) {
    return { ok: false, code: SERVER_ERRORS.includes(data.error) ? data.error : 'UNKNOWN' };
  }
  writeSession({ role: 'teacher', code: value });
  primeRecords(value, Array.isArray(data.records) ? data.records : []);
  return { ok: true, user: teacherUser() };
}

// 대시보드가 기록을 읽을 때 쓰는 교사 코드 (체험 모드는 '')
function getTeacherCode() {
  const session = readSession();
  return session && session.role === 'teacher' && typeof session.code === 'string' ? session.code : '';
}

async function signOut() {
  writeSession(null);
}

export const auth = Object.freeze({
  getCurrentUser,
  signInStudent,
  getLoginOptions,
  signInTeacher,
  getTeacherCode,
  signOut,
});
