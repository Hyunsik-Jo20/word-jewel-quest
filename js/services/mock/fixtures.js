// 체험 모드 예시 데이터 (spec 8.3–8.5, 14장).
// - 시각은 ISO 8601 + 한국 시간대, 날짜는 YYYY-MM-DD. 비율은 0–1, 점수는 정수.
// - 학생 개인정보를 담지 않는다(spec 14장): 학생은 반 번호로만 나타낸다. 이름·계정·비밀번호 없음.
// - 대시보드 체험 데이터는 js/services/sheet/demo.js가 이 값으로 기록 줄을 만든다.

// 가짜 데이터의 "지금" (금요일 오후). 날짜가 지나도 화면이 시안과 똑같이 보이게 고정한다.
export const MOCK_NOW = '2026-11-13T15:30:00+09:00';
export const app = { season: 1 };

export const classes = [
  { id: 'c-01', grade: 4, room: 2, label: '4학년 2반', currentPackId: 'p-animals' },
];

// 학생 24명 (반 번호 순). 화면에는 '4학년 2반 7번'처럼 번호로만 보인다
export const students = [
  { id: 's-01', classId: 'c-01', number: 1 },
  { id: 's-02', classId: 'c-01', number: 2 },
  { id: 's-03', classId: 'c-01', number: 3 },
  { id: 's-04', classId: 'c-01', number: 4 },
  { id: 's-05', classId: 'c-01', number: 5 },
  { id: 's-06', classId: 'c-01', number: 6 },
  { id: 's-07', classId: 'c-01', number: 7 },
  { id: 's-08', classId: 'c-01', number: 8 },
  { id: 's-09', classId: 'c-01', number: 9 },
  { id: 's-10', classId: 'c-01', number: 10 },
  { id: 's-11', classId: 'c-01', number: 11 },
  { id: 's-12', classId: 'c-01', number: 12 },
  { id: 's-13', classId: 'c-01', number: 13 },
  { id: 's-14', classId: 'c-01', number: 14 },
  { id: 's-15', classId: 'c-01', number: 15 },
  { id: 's-16', classId: 'c-01', number: 16 },
  { id: 's-17', classId: 'c-01', number: 17 },
  { id: 's-18', classId: 'c-01', number: 18 },
  { id: 's-19', classId: 'c-01', number: 19 },
  { id: 's-20', classId: 'c-01', number: 20 },
  { id: 's-21', classId: 'c-01', number: 21 },
  { id: 's-22', classId: 'c-01', number: 22 },
  { id: 's-23', classId: 'c-01', number: 23 },
  { id: 's-24', classId: 'c-01', number: 24 },
];

// 학생별 이번 주 요약. 체험 대시보드의 기록 줄을 만들 때 판 수·성공 비율·마지막 학습 시각으로 쓴다.
// 기록 없는 학생: plays 모두 0, accuracy null, lastPlayedAt null
const W = '2026-11-09';
export const weekStats = [
  { studentId: 's-07', weekStart: W, plays: { memory: 5, jewel: 3, listen: 6, speed: 0 }, accuracy: 0.88, lastPlayedAt: '2026-11-13T09:12:00+09:00' },
  { studentId: 's-08', weekStart: W, plays: { memory: 1, jewel: 3, listen: 6, speed: 2 }, accuracy: 0.95, lastPlayedAt: '2026-11-13T09:05:00+09:00' },
  { studentId: 's-11', weekStart: W, plays: { memory: 1, jewel: 2, listen: 5, speed: 1 }, accuracy: 0.90, lastPlayedAt: '2026-11-13T08:58:00+09:00' },
  { studentId: 's-14', weekStart: W, plays: { memory: 3, jewel: 5, listen: 2, speed: 1 }, accuracy: 0.91, lastPlayedAt: '2026-11-13T08:55:00+09:00' },
  { studentId: 's-02', weekStart: W, plays: { memory: 4, jewel: 2, listen: 1, speed: 2 }, accuracy: 0.92, lastPlayedAt: '2026-11-13T08:41:00+09:00' },
  { studentId: 's-05', weekStart: W, plays: { memory: 3, jewel: 1, listen: 2, speed: 1 }, accuracy: 0.83, lastPlayedAt: '2026-11-13T08:32:00+09:00' },
  { studentId: 's-09', weekStart: W, plays: { memory: 3, jewel: 1, listen: 2, speed: 1 }, accuracy: 0.89, lastPlayedAt: '2026-11-12T17:10:00+09:00' },
  { studentId: 's-12', weekStart: W, plays: { memory: 5, jewel: 1, listen: 2, speed: 1 }, accuracy: 0.76, lastPlayedAt: '2026-11-12T16:40:00+09:00' },
  { studentId: 's-17', weekStart: W, plays: { memory: 4, jewel: 2, listen: 2, speed: 1 }, accuracy: 0.87, lastPlayedAt: '2026-11-12T16:15:00+09:00' },
  { studentId: 's-03', weekStart: W, plays: { memory: 1, jewel: 5, listen: 2, speed: 1 }, accuracy: 0.86, lastPlayedAt: '2026-11-12T15:20:00+09:00' },
  { studentId: 's-19', weekStart: W, plays: { memory: 4, jewel: 2, listen: 1, speed: 1 }, accuracy: 0.84, lastPlayedAt: '2026-11-12T13:05:00+09:00' },
  { studentId: 's-16', weekStart: W, plays: { memory: 1, jewel: 4, listen: 2, speed: 2 }, accuracy: 0.85, lastPlayedAt: '2026-11-12T12:30:00+09:00' },
  { studentId: 's-24', weekStart: W, plays: { memory: 3, jewel: 2, listen: 1, speed: 1 }, accuracy: 0.85, lastPlayedAt: '2026-11-12T10:45:00+09:00' },
  { studentId: 's-18', weekStart: W, plays: { memory: 3, jewel: 1, listen: 2, speed: 1 }, accuracy: 0.82, lastPlayedAt: '2026-11-11T15:00:00+09:00' },
  { studentId: 's-20', weekStart: W, plays: { memory: 2, jewel: 0, listen: 1, speed: 3 }, accuracy: 0.58, lastPlayedAt: '2026-11-11T14:20:00+09:00' },
  { studentId: 's-04', weekStart: W, plays: { memory: 1, jewel: 1, listen: 1, speed: 3 }, accuracy: 0.79, lastPlayedAt: '2026-11-11T13:50:00+09:00' },
  { studentId: 's-10', weekStart: W, plays: { memory: 1, jewel: 3, listen: 1, speed: 1 }, accuracy: 0.80, lastPlayedAt: '2026-11-11T09:40:00+09:00' },
  { studentId: 's-06', weekStart: W, plays: { memory: 0, jewel: 1, listen: 3, speed: 1 }, accuracy: 0.77, lastPlayedAt: '2026-11-10T14:10:00+09:00' },
  { studentId: 's-22', weekStart: W, plays: { memory: 0, jewel: 1, listen: 1, speed: 3 }, accuracy: 0.78, lastPlayedAt: '2026-11-10T11:25:00+09:00' },
  { studentId: 's-01', weekStart: W, plays: { memory: 1, jewel: 2, listen: 0, speed: 0 }, accuracy: 0.63, lastPlayedAt: '2026-11-10T10:30:00+09:00' },
  { studentId: 's-15', weekStart: W, plays: { memory: 0, jewel: 1, listen: 1, speed: 2 }, accuracy: 0.74, lastPlayedAt: '2026-11-09T13:15:00+09:00' },
  { studentId: 's-13', weekStart: W, plays: { memory: 0, jewel: 0, listen: 0, speed: 0 }, accuracy: null, lastPlayedAt: null },
  { studentId: 's-21', weekStart: W, plays: { memory: 0, jewel: 0, listen: 0, speed: 0 }, accuracy: null, lastPlayedAt: null },
  { studentId: 's-23', weekStart: W, plays: { memory: 0, jewel: 0, listen: 0, speed: 0 }, accuracy: null, lastPlayedAt: null },
];

// 학생별·게임별 누적 기록 (7번 학생만). speed는 기록이 없어서 항목 자체가 없다.
export const gameRecords = [
  { studentId: 's-07', gameId: 'memory', plays: 12, best: { kind: 'time', value: 102000 }, lastPlayedAt: '2026-11-12T16:20:00+09:00' },
  { studentId: 's-07', gameId: 'jewel', plays: 7, best: { kind: 'score', value: 2340 }, lastPlayedAt: '2026-11-10T15:30:00+09:00' },
  { studentId: 's-07', gameId: 'listen', plays: 9, best: { kind: 'correct', value: 18, total: 20 }, lastPlayedAt: '2026-11-13T09:12:00+09:00' },
];

// 오늘의 단어·미션
export const dailyPlans = [
  { classId: 'c-01', date: '2026-11-13', wordId: 'w-rabbit', mission: { gameId: 'listen', starMultiplier: 2 } },
];

// 이번 주 단어 묶음 ANIMALS 20개 (spec 8.5 순서)
export const words = [
  { id: 'w-rabbit', en: 'rabbit', ko: '토끼', packId: 'p-animals' },
  { id: 'w-giraffe', en: 'giraffe', ko: '기린', packId: 'p-animals' },
  { id: 'w-squirrel', en: 'squirrel', ko: '다람쥐', packId: 'p-animals' },
  { id: 'w-turtle', en: 'turtle', ko: '거북', packId: 'p-animals' },
  { id: 'w-elephant', en: 'elephant', ko: '코끼리', packId: 'p-animals' },
  { id: 'w-cat', en: 'cat', ko: '고양이', packId: 'p-animals' },
  { id: 'w-dog', en: 'dog', ko: '개', packId: 'p-animals' },
  { id: 'w-bird', en: 'bird', ko: '새', packId: 'p-animals' },
  { id: 'w-fish', en: 'fish', ko: '물고기', packId: 'p-animals' },
  { id: 'w-pig', en: 'pig', ko: '돼지', packId: 'p-animals' },
  { id: 'w-cow', en: 'cow', ko: '소', packId: 'p-animals' },
  { id: 'w-horse', en: 'horse', ko: '말', packId: 'p-animals' },
  { id: 'w-duck', en: 'duck', ko: '오리', packId: 'p-animals' },
  { id: 'w-frog', en: 'frog', ko: '개구리', packId: 'p-animals' },
  { id: 'w-monkey', en: 'monkey', ko: '원숭이', packId: 'p-animals' },
  { id: 'w-lion', en: 'lion', ko: '사자', packId: 'p-animals' },
  { id: 'w-tiger', en: 'tiger', ko: '호랑이', packId: 'p-animals' },
  { id: 'w-bear', en: 'bear', ko: '곰', packId: 'p-animals' },
  { id: 'w-zebra', en: 'zebra', ko: '얼룩말', packId: 'p-animals' },
  { id: 'w-snake', en: 'snake', ko: '뱀', packId: 'p-animals' },
];

export const wordPacks = [
  { id: 'p-animals', code: 'ANIMALS', title: '동물', weekStart: '2026-11-09', wordIds: words.map((w) => w.id) },
];
