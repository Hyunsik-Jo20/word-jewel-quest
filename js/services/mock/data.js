// 앱 내용(오늘의 단어·단어 묶음·오늘의 미션)을 예시 데이터(fixtures)에서 꺼낸다.
// - 학생 기록·교사 대시보드는 js/services/sheet/data.js가 맡는다(기록 서버 또는 체험 모드).
// - 모든 함수는 Promise를 돌려준다. 돌려줄 때 깊은 복사를 해서 fixtures 원본은 바뀌지 않는다.

import {
  MOCK_NOW, app, classes, gameRecords, dailyPlans, wordPacks, words,
} from './fixtures.js';

const clone = (value) => (typeof structuredClone === 'function'
  ? structuredClone(value)
  : JSON.parse(JSON.stringify(value)));

function notFound(what, id) {
  const err = new Error(`${what} not found: ${id}`);
  err.code = 'NOT_FOUND';
  return err;
}

// Asia/Seoul 기준 YYYY-MM-DD
const seoulDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});
function seoulDate(iso) {
  const parts = {};
  for (const p of seoulDateFormatter.formatToParts(new Date(iso))) parts[p.type] = p.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function packSummary(packId) {
  const pack = wordPacks.find((p) => p.id === packId);
  return pack ? { code: pack.code, wordCount: pack.wordIds.length } : null;
}

function wordById(wordId) {
  const w = words.find((x) => x.id === wordId);
  return w ? { id: w.id, en: w.en, ko: w.ko } : null;
}

function planFor(classId, date) {
  return dailyPlans.find((p) => p.classId === classId && p.date === date) ?? null;
}

// 인트로 띠·오늘의 단어
async function getIntro() {
  const cls = classes[0];
  const plan = planFor(cls.id, seoulDate(MOCK_NOW));
  const pack = wordPacks.find((p) => p.id === cls.currentPackId);
  const todayWord = plan ? wordById(plan.wordId) : (pack ? wordById(pack.wordIds[0]) : null);
  const scores = gameRecords.filter((r) => r.best && r.best.kind === 'score').map((r) => r.best.value);
  return clone({
    season: app.season,
    pack: packSummary(cls.currentPackId),
    todayWord,
    classBestScore: scores.length ? Math.max(...scores) : null,
  });
}

// 게임 선택 화면의 이번 주 단어 묶음·오늘의 미션 (반과 상관없는 앱 내용)
export function getHomeContent() {
  const cls = classes[0];
  const plan = planFor(cls.id, seoulDate(MOCK_NOW));
  return clone({
    pack: packSummary(cls.currentPackId),
    mission: plan && plan.mission ? plan.mission : null,
  });
}

// 지금 화면에서는 쓰지 않지만 게임 단계용으로 만들어 둔다
async function getWordPack(packId) {
  const pack = wordPacks.find((p) => p.id === packId);
  if (!pack) throw notFound('word pack', packId);
  return clone({
    id: pack.id, code: pack.code, title: pack.title,
    words: pack.wordIds.map(wordById).filter(Boolean),
  });
}

export const content = Object.freeze({
  getIntro,
  getWordPack,
});
