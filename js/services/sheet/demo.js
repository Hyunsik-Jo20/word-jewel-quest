// 체험 모드 대시보드 기록: 예시 데이터(fixtures)의 이번 주 판 수·성공 비율·마지막 학습 시각으로
// 서버가 주는 것과 같은 모양의 기록 줄을 만든다. 학생은 '4-2-07'처럼 번호로만 나타낸다(이름 없음).
// - 날짜는 오늘을 기준으로 옮겨서, '이번 주'·'최근 30일' 거르기와 14일 차트가 늘 채워져 보이게 한다.
// - 같은 날에는 같은 데이터가 나오도록 씨앗(seed)을 둔 난수를 쓴다.

import { MOCK_NOW, classes, students, weekStats } from '../mock/fixtures.js';

const DAY = 86400000;
const KST = 9 * 3600000;

// 보석 게임 기본 미션 30개 순서 (jewel/js/levels.js)
const JEWEL_MISSIONS = [
  ['easy-1', 'ANT', 60], ['easy-2', 'BOY', 60], ['easy-3', 'CAT', 60], ['easy-4', 'DOG', 60], ['easy-5', 'SUN', 60],
  ['med-1', 'FISH', 90], ['med-2', 'STAR', 90], ['med-3', 'BOOK', 90], ['med-4', 'TREE', 90], ['med-5', 'MOON', 90],
  ['hard-1', 'APPLE', 120], ['hard-2', 'WATER', 120], ['hard-3', 'CAT&DOG', 120], ['hard-4', 'SUN&MOON', 120], ['hard-5', 'FOX&BEAR', 120],
  ['exp-1', 'PENCIL', 120], ['exp-2', 'FLOWER', 120], ['exp-3', 'BANANA', 120], ['exp-4', 'RABBIT', 120], ['exp-5', 'TIGER&LION', 120],
];

// 카드 뒤집기 단계별 단어 수·제한 시간 (memory/index.html의 LEVELS)
const MEMORY_LEVELS = { 1: [2, 50], 2: [3, 75], 3: [4, 100], 4: [5, 125], 5: [8, 200] };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const kstIso = (ms) => `${new Date(ms + KST).toISOString().slice(0, 19)}+09:00`;
const kstMidnight = (ms) => Math.floor((ms + KST) / DAY) * DAY - KST;

export function demoRecords(nowMs = Date.now()) {
  const cls = classes[0];
  const today = kstMidnight(nowMs);
  const mockDay = kstMidnight(Date.parse(MOCK_NOW));
  const seedDay = Math.floor(today / DAY);
  const out = [];

  for (const s of students) {
    const ws = weekStats.find((w) => w.studentId === s.id);
    if (!ws || !ws.lastPlayedAt) continue; // 기록 없는 학생
    const rnd = mulberry32(seedDay * 131 + s.number * 7919);
    const student = `${cls.grade}-${cls.room}-${String(s.number).padStart(2, '0')}`;
    const accuracy = typeof ws.accuracy === 'number' ? ws.accuracy : 0.7;

    // 마지막 학습: 예시 데이터의 '며칠 전, 몇 시'를 오늘 기준으로 옮긴다
    const lastMs = Date.parse(ws.lastPlayedAt);
    const daysAgo = Math.round((mockDay - kstMidnight(lastMs)) / DAY);
    let last = today - daysAgo * DAY + (lastMs - kstMidnight(lastMs));
    if (last > nowMs) last -= DAY;

    const memoryPlays = (ws.plays.memory || 0) + Math.floor(rnd() * 6);
    const jewelPlays = (ws.plays.jewel || 0) + Math.floor(rnd() * 5);
    const total = memoryPlays + jewelPlays;
    if (!total) continue;

    // 판마다 시각: 마지막 판은 위 시각, 나머지는 그 전 3주 안 수업 시간(9~16시)
    const times = [last];
    for (let i = 1; i < total; i += 1) {
      const day = kstMidnight(last) - Math.floor(rnd() * 21) * DAY;
      times.push(day + (9 * 60 + Math.floor(rnd() * 420)) * 60000);
    }
    times.sort((a, b) => a - b);
    const games = [...Array(memoryPlays).fill('memory'), ...Array(jewelPlays).fill('jewel')];
    for (let i = games.length - 1; i > 0; i -= 1) { // 섞기
      const j = Math.floor(rnd() * (i + 1));
      [games[i], games[j]] = [games[j], games[i]];
    }

    const memory = { '4-1': 0, '4-2': 0 };
    let jewelLevel = 0;
    games.forEach((game, i) => {
      const t = Math.min(times[i], nowMs - 60000);
      const base = { student, grade: cls.grade, cls: cls.room, num: s.number, game, ts: kstIso(t) };
      if (game === 'memory') {
        const sem = i < games.length / 3 && memory['4-1'] < 5 ? '4-1' : '4-2';
        const level = Math.min(5, memory[sem] + 1);
        const [n, limit] = MEMORY_LEVELS[level];
        const cleared = rnd() < accuracy - (level - 1) * 0.05;
        if (cleared) memory[sem] = Math.max(memory[sem], level);
        const left = cleared ? 5 + Math.floor(rnd() * 40) : 0;
        const found = cleared ? n : Math.floor(rnd() * n);
        out.push({
          ...base, sem, level, mission: '', words: '',
          score: found * 10 + Math.max(0, found - 1) * Math.floor(rnd() * 5) + left,
          cleared, seconds: limit - left, moves: found + Math.floor(rnd() * n * 2),
        });
      } else {
        const index = Math.min(JEWEL_MISSIONS.length - 1, jewelLevel);
        const [mission, words, limit] = JEWEL_MISSIONS[index];
        const cleared = rnd() < accuracy - index * 0.02;
        if (cleared) jewelLevel = Math.max(jewelLevel, index + 1);
        const left = cleared ? 5 + Math.floor(rnd() * (limit - 20)) : 0;
        out.push({
          ...base, sem: '', level: index + 1, mission, words,
          score: (cleared ? 300 + words.length * 120 : 80) + Math.floor(rnd() * 400) + left * 25,
          cleared, seconds: limit - left, moves: 8 + Math.floor(rnd() * 30),
        });
      }
    });
  }
  return out.sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
}
