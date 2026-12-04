// 듣고 쓰기 — 뭉치 만들기 계산 (화면과 상관없는 순수 계산만 둔다. window.ListenPick)
// - 영어 뭉치 오답: 철자·소리가 비슷한 단어. 같은 첫 글자, 비슷한 길이, 편집 거리가 작은 순.
//   같은 학기 단어를 먼저 쓰고(모자라면 다른 학기), listen/similar.js의 '비슷한 철자 단어'를 섞는다.
// - 그림·한글 뭉치 오답: 같은 학기의 다른 단어(그림은 그림 파일이 있는 단어만).
// - 동시에 떠 있는 두 뭉치의 정답이 앞부분이 겹치면(bed·bedroom, car·carrot) 짧은 쪽이 먼저 터져 버리므로 함께 내지 않는다.
// - 답과 소리가 똑같은 단어(listen/similar.js의 LISTEN_SOUNDALIKE: right–write 등)는 영어 뭉치 오답으로 넣지 않는다(spec 17.4).
// - 비슷한 철자 목록의 단어 중 그 학기 오답 후보 범위(FunEngWords.poolKeys) 밖 학기의 단어는 keepInPool로 뺀다.
//   예: 3-1 bag의 big(6-2)은 3·4학년 학기 문제에 나오지 않는다.
// - 계획 단어까지 합친 학기(spec 18장, docs/plans/spec-plan-words-games.md 3.2): 한 판 문제는 buildPlanShare로 고른다
//   (⌈n/3⌉은 그림 단어로 그림 뭉치, 나머지는 학기 전체에서 영어·한글 뭉치를 번갈아). 동시에 떠 있는 두 뭉치의 정답은
//   소리가 같은 짝(LISTEN_SOUNDALIKE)도 함께 내지 않는다(conflicts).
(function (global) {
  'use strict';

  function shuffle(list, rnd) {
    const a = list.slice();
    const r = rnd || Math.random;
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // 편집 거리(글자 넣기·빼기·바꾸기 횟수)
  function editDistance(a, b) {
    a = String(a); b = String(b);
    const prev = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j += 1) prev[j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      let diag = prev[0];
      prev[0] = i;
      for (let j = 1; j <= b.length; j += 1) {
        const keep = prev[j];
        prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
        diag = keep;
      }
    }
    return prev[b.length];
  }

  // 낮을수록 비슷하다
  function distance(answer, word) {
    let s = editDistance(answer, word) + Math.abs(answer.length - word.length) * 0.5;
    if (answer[0] === word[0]) s -= 1.5;                       // 같은 첫 글자
    if (answer.length > 2 && answer.slice(-2) === word.slice(-2)) s -= 0.5; // 끝소리가 같음(cat·hat)
    return s;
  }

  // 두 정답을 함께 띄우면 안 되는가 (같은 단어, 한쪽이 다른 쪽의 앞부분, 소리가 똑같은 짝 two·too)
  function conflicts(a, b) {
    return a === b || a.startsWith(b) || b.startsWith(a) || soundalike(a, b);
  }

  // 두 단어가 소리가 똑같은 짝인가 (listen/similar.js의 window.LISTEN_SOUNDALIKE, 부를 때마다 읽는다)
  // 소리가 같으면 학생이 들은 대로 써도 어느 쪽이 답인지 알 수 없으므로 오답으로 넣지 않는다
  // 대소문자·앞뒤 빈칸은 무시한다(선생님이 ['Right', 'Write']로 적어도 막힘)
  const norm = (v) => String(v == null ? '' : v).toLowerCase().trim();
  function soundalike(a, b) {
    a = norm(a); b = norm(b);
    if (!a || !b) return false;
    const pairs = Array.isArray(global.LISTEN_SOUNDALIKE) ? global.LISTEN_SOUNDALIKE : [];
    return pairs.some((p) => {
      if (!Array.isArray(p)) return false;
      const x = norm(p[0]), y = norm(p[1]);
      return (x === a && y === b) || (x === b && y === a);
    });
  }

  // 비슷한 철자 목록에서 오답 후보 범위 밖 학기의 단어를 뺀다 (spec 17.4 학년 묶음 규칙)
  // words: 단어 목록, pool: { '3-1': [...] }(이 학기의 오답 후보 학기), semOf(word): 그 단어가 있는 학기, 학기 단어가 아니면 ''
  // 학기 단어가 아닌 단어(look·boot 등)는 그대로 둔다
  function keepInPool(words, pool, semOf) {
    return (words || []).filter((w) => {
      const s = semOf(String(w || '').toLowerCase().trim());
      return !s || Object.prototype.hasOwnProperty.call(pool || {}, s);
    });
  }

  // 영어 뭉치 오답 count개
  // answer: 정답 영어, sem: 학기, bySem: { '3-1': ['book', ...] }, curated: similar.js 목록, rnd: 난수
  function englishDistractors(answer, sem, bySem, curated, count, rnd) {
    const r = rnd || Math.random;
    const pool = new Map(); // 단어 → 점수
    const add = (word, bonus) => {
      const w = String(word || '').toLowerCase().trim();
      if (!/^[a-z]+$/.test(w) || w === answer || soundalike(answer, w)) return; // 소리가 같은 짝(right–write)은 건너뜀
      const s = distance(answer, w) + bonus;
      if (!pool.has(w) || pool.get(w) > s) pool.set(w, s);
    };
    (curated || []).forEach((w) => add(w, -1));                       // 직접 고른 비슷한 철자 단어
    (bySem[sem] || []).forEach((w) => add(w, 0));                     // 같은 학기
    Object.keys(bySem).forEach((s) => { if (s !== sem) bySem[s].forEach((w) => add(w, 1)); }); // 다른 학기
    return [...pool.entries()]
      .map(([w, s]) => ({ w, s: s + r() * 1.2 }))                     // 판마다 조금씩 다르게
      .sort((x, y) => x.s - y.s)
      .slice(0, count)
      .map((x) => x.w);
  }

  // 같은 학기에서 다른 단어 count개 (ok(word)가 true인 단어만)
  function otherWords(answer, list, count, ok, rnd) {
    return shuffle(list.filter((w) => w !== answer && (!ok || ok(w))), rnd).slice(0, count);
  }

  // 한 판의 문제 순서: [{ en, type }]
  // words: 학기 단어 [{ en, ko }], n: 문제 수, picOk(en): 그림 뭉치를 만들 수 있는가
  function buildPlan(words, n, picOk, rnd) {
    const picked = shuffle(words, rnd).slice(0, n);
    const types = [];
    while (types.length < picked.length) types.push(...shuffle(['en', 'pic', 'ko'], rnd));
    let flip = 0;
    return picked.map((w, i) => {
      let type = types[i];
      if (type === 'pic' && !picOk(w.en)) { type = flip % 2 ? 'ko' : 'en'; flip += 1; }
      return { en: w.en, type };
    });
  }

  // 계획 단어까지 합친 학기의 한 판 문제 순서: [{ en, type }] (spec-plan-words-games 3.2, 결정 9)
  // ⌈n/3⌉은 그림 뭉치를 만들 수 있는 단어(picOk)에서 골라 그림 뭉치로 낸다(모자라면 있는 만큼).
  // 나머지는 학기 전체(그림 없는 단어 포함)에서 무작위로 골라 영어·한글 뭉치를 번갈아 낸다. 순서는 섞는다.
  function buildPlanShare(words, n, picOk, rnd) {
    const r = rnd || Math.random;
    const count = Math.min(n, words.length);
    const pics = shuffle(words.filter((w) => picOk(w.en)), r).slice(0, Math.ceil(count / 3));
    const used = new Set(pics.map((w) => w.en));
    const rest = shuffle(words.filter((w) => !used.has(w.en)), r).slice(0, count - pics.length);
    let flip = r() < 0.5 ? 0 : 1;
    const out = pics.map((w) => ({ en: w.en, type: 'pic' }))
      .concat(rest.map((w) => { flip += 1; return { en: w.en, type: flip % 2 ? 'ko' : 'en' }; }));
    return shuffle(out, r);
  }

  // 첫 글자 + 글자 수 힌트: apple → "a _ _ _ _"
  function letterHint(word) {
    const w = String(word || '');
    return w ? [w[0], ...Array(Math.max(0, w.length - 1)).fill('_')].join(' ') : '';
  }

  global.ListenPick = Object.freeze({
    shuffle, editDistance, distance, conflicts, soundalike, keepInPool, englishDistractors, otherWords, buildPlan, buildPlanShare, letterHint,
  });
})(typeof window !== 'undefined' ? window : globalThis);
