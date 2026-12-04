// 데이터 읽기 + 대시보드 계산 (spec 14장).
// - 기록 한 줄 모양(서버·체험 모드 같음):
//   { student:'4-2-07', grade, cls, num, game:'memory'|'jewel'|'listen'|'speed', sem, level, mission, words,
//     score, cleared, seconds, moves, missed:'apple,turtle'(듣고 쓰기 놓친 단어·스피드 퀴즈 틀린 단어), ts:'2026-12-01T09:12:00+09:00' }
// - 교사 대시보드: 서버가 있으면 GET /api/records?code= 로 받은 기록, 없으면 체험 모드 예시 기록(demo.js).
// - 학생 게임 선택 화면: 이 기기에서 한 기록(js/lib/records.js의 history)으로 최고 기록·판 수를 보여 준다.
// - 읽기 함수는 Promise를 돌려주고, 계산 함수(summarize·studentDetail·toCsv 등)는 바로 값을 돌려준다.
// - 돌려주는 값은 날것(숫자, ms, ISO). 사람이 읽는 글자는 js/lib/format.js가 만든다.

import { GAME_IDS } from '../../content/games.js';
import { content, getHomeContent } from '../mock/data.js';
import { rec, getSettings, isDemo, studentUser } from './settings.js';
import { readSession, takePrimedRecords } from './session.js';
import { demoRecords } from './demo.js';

const DAY = 86400000;
const KST = 9 * 3600000;
const LOAD_TIMEOUT = 20000;

export const RECORD_GAMES = ['memory', 'jewel', 'listen', 'speed'];
// 학기 목록은 공통 단어 한 겹(js/lib/words.js, window.FunEngWords)에서 읽는다. index.html이 모듈보다 먼저 불러온다.
// 한 겹을 못 불러왔을 때만 이 목록으로 돌아간다(안전 장치)
const FALLBACK_SEMS = ['3-1', '3-2', '4-1', '4-2'];
const MEMORY_LEVELS = 5; // 카드 뒤집기·듣고 쓰기·스피드 퀴즈 모두 학기마다 5단계
const MISSED_RE = /^[a-z ,]*$/;
const MISSED_TOP = 10;
// 보석 게임 기본 단계 수 (jewel/js/levels.js): 3·4학년 단계 1~30, 5·6학년 단계 31~50 → 학년 묶음별 전체 단계 30·50
const JEWEL_MISSIONS = { '3-4': 30, '5-6': 50 };
// 보석 학기 코스(jewel/js/levels.js buildSemesterCourse, spec.md 18장): 학기마다 10단계. 기록은 sem이 학기, level이 코스 안 순서(1~10)
const JEWEL_COURSE_LEVELS = 10;

// ---- 날짜 (모두 한국 시간 기준) ----
const dayIndex = (ms) => Math.floor((ms + KST) / DAY);
const dayStart = (index) => index * DAY - KST;
export const dayKey = (ms) => new Date(ms + KST).toISOString().slice(0, 10);
export const kstIso = (ms) => `${new Date(ms + KST).toISOString().slice(0, 19)}+09:00`;
const kstText = (ms) => new Date(ms + KST).toISOString().slice(0, 19).replace('T', ' ');

function fail(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

// 서버·이 기기·체험 기록 한 줄을 같은 모양으로 (틀린 줄은 null). t = 시각(ms)
export function normalizeRecord(r) {
  if (!r || typeof r !== 'object') return null;
  const s = rec().parseStudent(r.student);
  if (!s || !RECORD_GAMES.includes(r.game)) return null;
  const t = Date.parse(r.ts);
  if (!Number.isFinite(t)) return null;
  const n = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);
  return {
    student: s.student, grade: s.grade, cls: s.cls, num: s.num,
    game: r.game,
    sem: String(r.sem ?? '').trim(),
    level: Math.max(0, n(r.level)),
    mission: String(r.mission ?? '').trim(),
    words: String(r.words ?? '').trim(),
    score: Math.max(0, n(r.score)),
    cleared: r.cleared === true || r.cleared === 'true',
    seconds: Math.max(0, n(r.seconds)),
    moves: Math.max(0, n(r.moves)),
    missed: cleanMissed(r.missed),
    ts: kstIso(t),
    t,
  };
}

// 놓친 단어 글자 'apple, turtle' → 'apple,turtle' (모양이 틀리면 '')
function cleanMissed(value) {
  const s = String(value ?? '').trim().toLowerCase().slice(0, 200);
  if (!s || !MISSED_RE.test(s)) return '';
  return s.split(',').map((w) => w.trim()).filter((w) => /^[a-z]+$/.test(w)).join(',');
}

const normalizeAll = (list) => (Array.isArray(list) ? list : [])
  .map(normalizeRecord).filter(Boolean).sort((a, b) => a.t - b.t);

// ---- 학생 화면 ----

// 연속 학습한 날 수 (오늘 또는 어제까지 이어진 날)
function streakDays(records, nowMs) {
  const days = new Set(records.map((r) => dayIndex(r.t)));
  let day = dayIndex(nowMs);
  if (!days.has(day)) day -= 1;
  let count = 0;
  while (days.has(day)) { count += 1; day -= 1; }
  return count;
}

async function getStudentHome(studentId) {
  const student = studentUser(studentId);
  if (!student) {
    const err = new Error(`student not found: ${studentId}`);
    err.code = 'NOT_FOUND';
    throw err;
  }
  const now = Date.now();
  const mine = normalizeAll(rec().history(student.id));
  const records = {};
  for (const gameId of GAME_IDS) {
    const list = mine.filter((r) => r.game === gameId);
    records[gameId] = list.length
      ? {
        plays: list.length,
        best: { kind: 'score', value: Math.max(...list.map((r) => r.score)) },
        lastPlayedAt: list[list.length - 1].ts,
      }
      : { plays: 0, best: null, lastPlayedAt: null };
  }
  return {
    asOf: kstIso(now),
    student,
    stars: mine.filter((r) => r.cleared).length * 5, // 단계를 깰 때마다 별 5개
    streakDays: streakDays(mine, now),
    ...getHomeContent(),
    records,
  };
}

// ---- 교사 대시보드: 기록 불러오기 ----
// 돌려주는 값: { mode:'demo'|'server', records, fetchedAt(ms), school }
// 실패하면 Error(code: 'NETWORK' | 'BAD_CODE' | 'TOO_MANY' | 'NOT_CONFIGURED' | 'SHEET_ERROR' | 'BAD_RESPONSE' | 'UNKNOWN')
async function getTeacherRecords() {
  const school = getSettings().schoolName;
  const now = Date.now();
  if (isDemo()) return { mode: 'demo', records: normalizeAll(demoRecords(now)), fetchedAt: now, school };

  const session = readSession();
  const code = session && session.role === 'teacher' && typeof session.code === 'string' ? session.code : '';
  if (!code) throw fail('BAD_CODE');
  let raw = takePrimedRecords(code);
  if (!raw) {
    const res = await rec().get('/api/records', { code }, { timeout: LOAD_TIMEOUT })
      .catch((err) => { throw fail(err && err.code === 'BAD_RESPONSE' ? 'BAD_RESPONSE' : 'NETWORK'); });
    if (!res.ok) throw fail(typeof res.error === 'string' ? res.error : 'UNKNOWN');
    raw = res.records;
  }
  return { mode: 'server', records: normalizeAll(raw), fetchedAt: Date.now(), school };
}

// ---- 교사 대시보드: 계산 ----

export const classKeyOf = (r) => `${r.grade}-${r.cls}`;

// 기록에 있는 반 목록 (학년·반 순)
export function classOptions(records) {
  const map = new Map();
  for (const r of records) {
    const key = classKeyOf(r);
    const c = map.get(key) || { key, grade: r.grade, cls: r.cls, label: `${r.grade}학년 ${r.cls}반`, plays: 0, lastAt: 0 };
    c.plays += 1;
    c.lastAt = Math.max(c.lastAt, r.t);
    map.set(key, c);
  }
  return [...map.values()].sort((a, b) => a.grade - b.grade || a.cls - b.cls);
}

// 처음 보여 줄 반: 가장 최근에 기록이 생긴 반 (기록이 없으면 'all')
export function defaultClassKey(records) {
  const options = classOptions(records);
  if (!options.length) return 'all';
  return options.reduce((a, b) => (b.lastAt > a.lastAt ? b : a)).key;
}

// 기간 시작(ms). 'week' 이번 주 월요일 0시, '30d' 오늘 포함 30일, 'all' 처음부터
export function periodStart(period, nowMs) {
  const today = dayIndex(nowMs);
  if (period === 'week') {
    const dow = (today + 4) % 7; // 1970-01-01은 목요일 (0 = 일요일)
    return dayStart(today - ((dow + 6) % 7));
  }
  if (period === '30d') return dayStart(today - 29);
  return null;
}

const inClass = (r, classKey) => classKey === 'all' || classKeyOf(r) === classKey;
const inGame = (r, game) => game === 'all' || r.game === game;

export function filterRecords(records, { classKey = 'all', period = 'all', game = 'all' } = {}, nowMs = Date.now()) {
  const start = periodStart(period, nowMs);
  return records.filter((r) => inClass(r, classKey) && inGame(r, game) && (start === null || r.t >= start));
}

// 카드 뒤집기 진행 비교: 높은 학기가 먼저, 같은 학기면 높은 단계
function betterMemory(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a.sem !== b.sem) return a.sem > b.sem ? a : b;
  return a.level >= b.level ? a : b;
}

function groupByStudent(records) {
  const map = new Map();
  for (const r of records) {
    if (!map.has(r.student)) map.set(r.student, []);
    map.get(r.student).push(r);
  }
  return map;
}

// 그 학생의 모든 기록에서 본 진행 (카드 뒤집기·듣고 쓰기·스피드 퀴즈 최고 학기·단계, 보석 최고 미션)
// 보석 최고 미션은 기본 코스 기록(sem '')만 센다. 학기 코스 1~10단계가 기본 1~10단계와 섞이지 않게
function progressOf(all) {
  let memory = null;
  let listen = null;
  let speed = null;
  let jewel = 0;
  for (const r of all) {
    if (!r.cleared) continue;
    if (r.game === 'memory' && r.sem) memory = betterMemory(memory, { sem: r.sem, level: r.level });
    if (r.game === 'listen' && r.sem) listen = betterMemory(listen, { sem: r.sem, level: r.level });
    if (r.game === 'speed' && r.sem) speed = betterMemory(speed, { sem: r.sem, level: r.level });
    if (r.game === 'jewel' && !r.sem) jewel = Math.max(jewel, r.level);
  }
  return { memory, listen, speed, jewel: jewel || null };
}

// 화면이 쓰는 대시보드 모양
// filters = { classKey, period, game }
// → { filtered, start, summary, daily, rows }
export function summarize(records, filters, nowMs = Date.now()) {
  const filtered = filterRecords(records, filters, nowMs);
  const allByStudent = groupByStudent(records);
  const byStudent = groupByStudent(filtered);

  const rows = [...byStudent.entries()].map(([student, list]) => {
    const cleared = list.filter((r) => r.cleared).length;
    const best = list.reduce((a, r) => (!a || r.score > a.score ? { score: r.score, game: r.game } : a), null);
    const { memory, listen, speed, jewel } = progressOf(allByStudent.get(student) || []);
    const first = list[0];
    return {
      student, grade: first.grade, cls: first.cls, num: first.num,
      label: `${first.grade}학년 ${first.cls}반 ${first.num}번`,
      lastAt: list[list.length - 1].t,
      plays: list.length,
      cleared,
      rate: list.length ? cleared / list.length : null,
      memoryBest: memory,
      listenBest: listen,
      speedBest: speed,
      jewelBest: jewel,
      best,
    };
  });

  const rates = rows.map((r) => r.rate).filter((v) => v !== null);
  let topGame = null;
  for (const game of RECORD_GAMES) {
    const plays = filtered.filter((r) => r.game === game).length;
    if (plays > 0 && (!topGame || plays > topGame.plays)) topGame = { game, plays };
  }

  // 최근 14일 날짜별 판 수 (반·게임 거르기만 적용, 기간 거르기는 쓰지 않음)
  const today = dayIndex(nowMs);
  const daily = Array.from({ length: 14 }, (_, i) => {
    const index = today - 13 + i;
    return { day: dayKey(dayStart(index)), index, memory: 0, jewel: 0, listen: 0, speed: 0 };
  });
  for (const r of records) {
    if (!inClass(r, filters.classKey || 'all') || !inGame(r, filters.game || 'all')) continue;
    const slot = daily[dayIndex(r.t) - (today - 13)];
    if (slot) slot[r.game] += 1;
  }

  return {
    filtered,
    start: periodStart(filters.period, nowMs),
    summary: {
      students: rows.length,
      plays: filtered.length,
      cleared: filtered.filter((r) => r.cleared).length,
      avgRate: rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null,
      topGame,
    },
    daily,
    rows,
  };
}

// 자주 틀린 단어: 반·기간 거르기만 적용(게임 거르기는 쓰지 않음 — 놓친·틀린 단어는 듣고 쓰기·스피드 퀴즈 기록에 있고 둘을 합친다)
// → [{ word, count(놓친·틀린 판 수), students(학생 수) }] 많은 순 상위 10개. 한 판에서 같은 단어는 한 번만 센다
export function missedWords(records, { classKey = 'all', period = 'all' } = {}, nowMs = Date.now(), top = MISSED_TOP) {
  const list = filterRecords(records, { classKey, period, game: 'all' }, nowMs);
  const map = new Map();
  for (const r of list) {
    if (!r.missed) continue;
    for (const word of new Set(r.missed.split(','))) {
      if (!word) continue;
      const m = map.get(word) || { word, count: 0, who: new Set() };
      m.count += 1;
      m.who.add(r.student);
      map.set(word, m);
    }
  }
  return [...map.values()]
    .map((m) => ({ word: m.word, count: m.count, students: m.who.size }))
    .sort((a, b) => b.count - a.count || b.students - a.students || a.word.localeCompare(b.word))
    .slice(0, top);
}

// 목록 정렬. key: num | student | last | plays | rate | memory | jewel | score
export function sortRows(rows, key = 'num', dir = 'asc') {
  const sign = dir === 'desc' ? -1 : 1;
  const byNumber = (a, b) => a.grade - b.grade || a.cls - b.cls || a.num - b.num;
  const memoryValue = (r) => (r.memoryBest ? `${r.memoryBest.sem}:${r.memoryBest.level}` : '');
  const value = {
    last: (r) => r.lastAt,
    plays: (r) => r.plays,
    rate: (r) => (r.rate === null ? -1 : r.rate),
    jewel: (r) => r.jewelBest || 0,
    score: (r) => (r.best ? r.best.score : -1),
  }[key];
  return rows.slice().sort((a, b) => {
    let d = 0;
    if (key === 'memory') d = memoryValue(a) < memoryValue(b) ? -1 : memoryValue(a) > memoryValue(b) ? 1 : 0;
    else if (value) d = value(a) - value(b);
    return d * sign || byNumber(a, b) * (key === 'num' || key === 'student' ? sign : 1);
  });
}

// 학생 상세의 기본 학기 줄: 그 학생 학년 묶음의 학기(5학년 → 5-1~6-2). 그 묶음에 단어가 아직 없으면 단어가 있는 학기 전부,
// 단어 한 겹이나 단어 파일을 못 불러왔으면 예전 4학기(FALLBACK_SEMS).
// 기록에 있는 다른 학기(복습한 학기)는 studentDetail이 더한다. 학기 열쇠는 기본 단어에서 오므로 ready() 전에도 같다
function gradeSems(grade) {
  const fw = typeof window !== 'undefined' ? window.FunEngWords : null;
  const all = fw ? fw.sets() : [];
  if (!all.length) return FALLBACK_SEMS;
  const mine = all.filter((x) => x.band === fw.bandOf(grade));
  return (mine.length ? mine : all).map((x) => x.key);
}

// 학생 상세의 보석 게임 전체 단계: 학년 묶음별(3·4학년 30, 5·6학년 50). 묶음은 단어 한 겹의 bandOf, 한 겹이 없으면 같은 규칙
// (5·6 → '5-6', 그 밖 → '3-4')으로 정한다. 최고 단계가 더 크면(선생님 코스 등) studentDetail이 그 값을 쓴다
function jewelTotal(grade) {
  const fw = typeof window !== 'undefined' ? window.FunEngWords : null;
  const band = fw && typeof fw.bandOf === 'function' ? fw.bandOf(grade) : (grade === 5 || grade === 6 ? '5-6' : '3-4');
  return JEWEL_MISSIONS[band] || JEWEL_MISSIONS['3-4'];
}

// 학생 한 명의 자세한 기록 (모든 기간·모든 게임)
export function studentDetail(records, studentId) {
  const list = records.filter((r) => r.student === studentId);
  if (!list.length) return null;
  const s = list[0];
  const baseSems = gradeSems(s.grade);
  const sems = [...new Set([...baseSems, ...list.filter((r) => r.game === 'memory' && r.sem).map((r) => r.sem)])].sort();
  const memory = sems.map((sem) => ({
    sem,
    cleared: Math.min(MEMORY_LEVELS, list.filter((r) => r.game === 'memory' && r.sem === sem && r.cleared)
      .reduce((m, r) => Math.max(m, r.level), 0)),
    plays: list.filter((r) => r.game === 'memory' && r.sem === sem).length,
  }));
  const listenSems = [...new Set([...baseSems, ...list.filter((r) => r.game === 'listen' && r.sem).map((r) => r.sem)])].sort();
  const listen = listenSems.map((sem) => ({
    sem,
    cleared: Math.min(MEMORY_LEVELS, list.filter((r) => r.game === 'listen' && r.sem === sem && r.cleared)
      .reduce((m, r) => Math.max(m, r.level), 0)),
    plays: list.filter((r) => r.game === 'listen' && r.sem === sem).length,
  }));
  const speedSems = [...new Set([...baseSems, ...list.filter((r) => r.game === 'speed' && r.sem).map((r) => r.sem)])].sort();
  const speed = speedSems.map((sem) => ({
    sem,
    cleared: Math.min(MEMORY_LEVELS, list.filter((r) => r.game === 'speed' && r.sem === sem && r.cleared)
      .reduce((m, r) => Math.max(m, r.level), 0)),
    plays: list.filter((r) => r.game === 'speed' && r.sem === sem).length,
  }));
  // 보석 기본 코스(sem '')의 최고 미션. 학기 코스 기록은 아래 jewelCourse로 따로(학기마다 깬 최고 단계·판 수, 기록이 있는 학기만)
  const jewelBest = list.filter((r) => r.game === 'jewel' && !r.sem && r.cleared).reduce((m, r) => Math.max(m, r.level), 0);
  const jewelSems = [...new Set(list.filter((r) => r.game === 'jewel' && r.sem).map((r) => r.sem))].sort();
  const jewelCourse = jewelSems.map((sem) => ({
    sem,
    cleared: Math.min(JEWEL_COURSE_LEVELS, list.filter((r) => r.game === 'jewel' && r.sem === sem && r.cleared)
      .reduce((m, r) => Math.max(m, r.level), 0)),
    plays: list.filter((r) => r.game === 'jewel' && r.sem === sem).length,
  }));
  const pick = (r) => ({
    t: r.t, ts: r.ts, game: r.game, sem: r.sem, level: r.level, mission: r.mission, words: r.words,
    score: r.score, cleared: r.cleared, seconds: r.seconds, moves: r.moves, missed: r.missed,
  });
  return {
    student: s.student,
    label: `${s.grade}학년 ${s.cls}반 ${s.num}번`,
    plays: list.length,
    cleared: list.filter((r) => r.cleared).length,
    lastAt: list[list.length - 1].t,
    series: Object.fromEntries(RECORD_GAMES.map((g) => [g, list.filter((r) => r.game === g).slice(-20).map(pick)])),
    memory,
    listen,
    listenPlays: list.filter((r) => r.game === 'listen').length,
    speed,
    speedPlays: list.filter((r) => r.game === 'speed').length,
    jewel: { best: jewelBest, total: Math.max(jewelTotal(s.grade), jewelBest) },
    jewelCourse,
    jewelCourseLevels: JEWEL_COURSE_LEVELS,
    recent: list.slice(-10).reverse().map(pick),
  };
}

// CSV (엑셀에서 한글이 깨지지 않게 UTF-8 BOM). 열은 구글 시트 '기록' 탭과 같다
export const CSV_HEADER = ['시간', '학생', '학년', '반', '번호', '게임', '학기', '단계', '미션', '단어', '점수', '결과', '걸린시간', '움직임', '놓친단어'];
export function toCsv(records) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // 엑셀이 수식으로 읽지 않게
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [CSV_HEADER, ...records.map((r) => [
    kstText(r.t), r.student, r.grade, r.cls, r.num, r.game, r.sem, r.level, r.mission, r.words,
    r.score, r.cleared ? '성공' : '실패', r.seconds, r.moves, r.missed,
  ])].map((row) => row.map(cell).join(','));
  return `﻿${lines.join('\r\n')}\r\n`;
}

export const data = Object.freeze({
  getIntro: content.getIntro,
  getWordPack: content.getWordPack,
  getStudentHome,
  getTeacherRecords,
  // 계산 (바로 값을 돌려줌)
  dayKey,
  periodStart,
  classOptions,
  defaultClassKey,
  summarize,
  sortRows,
  studentDetail,
  missedWords,
  toCsv,
});
