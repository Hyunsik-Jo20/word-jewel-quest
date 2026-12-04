// 스피드 퀴즈 — 문제 만들기·점수 계산 (화면과 상관없는 순수 계산만 둔다. window.SpeedQuiz)
// - 문제 유형 4가지: 1 영어→뜻, 2 영어→그림, 3 그림·뜻→영어, 4 소리→그림(그림이 모자라면 영어)
// - 오답 보기는 같은 학기의 다른 단어. 5단계는 영어 보기에 철자 비슷한 함정 단어(listen/similar.js)를 섞는다.
// - 정답과 함께 나오면 답이 둘처럼 보이는 단어는 그 문제의 보기(함정·같은 학기 오답 모두)에 넣지 않는다(spec 17.4):
//   헷갈리는 짝(ctx.confusable), 소리가 같은 짝(ctx.soundalike), 앞부분이 겹치는 단어(singer·sing, eraser·erase).
// - 같은 학기 단어를 섞어 한 바퀴씩 낸다(직전과 같은 단어는 나오지 않음).
// - 계획 단어까지 합친 학기(spec 18장, docs/plans/spec-plan-words-games.md 3.3): 뜻이 겹치는 단어(ctx.sameKo, look·see)도 보기에
//   함께 넣지 않고, 문제는 "그림 단어 덱"과 "나머지 덱"에서 3문제마다 1문제를 그림 단어로 낸다(ctx.picShare).
(function (global) {
  'use strict';

  // n: 보기 수, types: 나올 수 있는 문제 유형, limit: 문제당 제한(초, 0 = 없음), goal: 성공 기준(60초 안 정답 수), trap: 함정 보기
  const LEVELS = Object.freeze({
    1: Object.freeze({ n: 3, types: [1, 2], limit: 0, goal: 8, trap: false }),
    2: Object.freeze({ n: 4, types: [1, 2, 3], limit: 0, goal: 10, trap: false }),
    3: Object.freeze({ n: 4, types: [1, 2, 3, 4], limit: 0, goal: 12, trap: false }),
    4: Object.freeze({ n: 4, types: [1, 2, 3, 4], limit: 5, goal: 14, trap: false }),
    5: Object.freeze({ n: 4, types: [1, 2, 3, 4], limit: 3, goal: 16, trap: true }),
  });
  const RULES = Object.freeze({
    GAME_SEC: 60,      // 한 판 60초
    BASE: 10,          // 정답 10점 × 배수
    BONUS_EVERY: 5,    // 5콤보마다
    BONUS_SEC: 3,      // +3초
    WRONG_SEC: 2,      // 오답 -2초
    FEVER_EVERY: 10,   // 10콤보마다 피버
    FEVER_SEC: 5,      // 5초 동안
    FEVER_X: 2,        // 점수 2배
    PRACTICE_N: 20,    // 연습 모드: 20문제
    TRAPS: 2,          // 5단계 영어 보기에 섞는 함정 단어 수(최대)
  });

  function shuffle(list, rnd) {
    const a = list.slice();
    const r = rnd || Math.random;
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // ---- 점수 ----
  // combo: 이 정답까지 이어진 콤보 수(이번 정답 포함). 1·2 → ×1, 3~5 → ×2, 6 이상 → ×3
  function multiplier(combo) { return combo >= 6 ? 3 : combo >= 3 ? 2 : 1; }
  // 정답 하나의 점수. fever: 피버 타임 중에 맞혔는가(추가 2배)
  function points(combo, fever) { return RULES.BASE * multiplier(combo) * (fever ? RULES.FEVER_X : 1); }
  // 이 콤보에서 늘어나는 시간(초): 5·10·15…콤보에 +3초
  function bonusAt(combo) { return combo > 0 && combo % RULES.BONUS_EVERY === 0 ? RULES.BONUS_SEC : 0; }
  // 이 콤보에서 피버가 시작되는가: 10·20·30…콤보
  function feverAt(combo) { return combo > 0 && combo % RULES.FEVER_EVERY === 0; }

  // ---- 문제 ----
  // ctx = { level, words:[{ en, ko }](같은 학기), hasImg(en), voice():영어 음성이 있는가, similar:{ en:[비슷한 철자] },
  //         confusable:[[영어, 영어]](헷갈리는 짝, listen/similar.js의 WORD_CONFUSABLE), soundalike:[[영어, 영어]](소리가 같은 짝,
  //         LISTEN_SOUNDALIKE), sameKo(a, b):뜻이 겹치는가(speed.js가 FunEngWords.sameMeaning으로 넘김), picShare:그림 단어 몫 쓰기,
  //         rnd }  — confusable·soundalike가 없으면 빈 목록, sameKo가 없으면 겹치지 않는 것으로 본다
  const cfgOf = (ctx) => LEVELS[ctx.level] || LEVELS[1];
  const norm = (v) => String(v == null ? '' : v).toLowerCase().trim();
  // a·b가 짝 목록(pairs)에 있는 짝인가 (순서·대소문자·앞뒤 빈칸 무시). 짝 목록마다 'x|y' Set을 한 번만 만든다(문제마다 약 100단어를 검사)
  const pairSets = new WeakMap();
  function pairSet(pairs) {
    let set = pairSets.get(pairs);
    if (!set) {
      set = new Set();
      pairs.forEach((p) => {
        if (!Array.isArray(p)) return;
        const x = norm(p[0]), y = norm(p[1]);
        set.add(x + '|' + y); set.add(y + '|' + x);
      });
      pairSets.set(pairs, set);
    }
    return set;
  }
  function paired(pairs, a, b) {
    if (!Array.isArray(pairs)) return false;
    return pairSet(pairs).has(a + '|' + b);
  }
  // 앞부분이 겹치는가: 한쪽이 다른 쪽으로 시작한다 (singer·sing, artist·art, rainy·rain, eraser·erase, car·carrot)
  const overlap = (a, b) => a.startsWith(b) || b.startsWith(a);
  // 정답 en의 보기에 w를 넣으면 안 되는가: 같은 단어, 앞부분 겹침, 헷갈리는 짝, 소리가 같은 짝, 뜻이 겹침 (함께 나오면 정답이 둘처럼 보인다)
  const clash = (en, w, ctx) => w === en || overlap(en, w) || paired(ctx.confusable, en, w) || paired(ctx.soundalike, en, w)
    || (typeof ctx.sameKo === 'function' && !!ctx.sameKo(en, w));
  const others = (en, ctx, ok) => ctx.words.map((w) => w.en).filter((w) => !clash(en, w, ctx) && (!ok || ok(w)));

  // 그림 보기를 만들 수 있는가: 정답 그림 + 같은 학기 다른 단어 그림이 (보기 수 - 1)개 이상
  function picOptionsOk(en, ctx) {
    return !!ctx.hasImg(en) && others(en, ctx, ctx.hasImg).length >= cfgOf(ctx).n - 1;
  }

  // 이 단어로 이 유형의 문제를 낼 수 있는가
  function feasible(type, en, ctx) {
    if (type === 1 || type === 3) return true;
    if (type === 2) return picOptionsOk(en, ctx);
    if (type === 4) return !!(ctx.voice && ctx.voice());
    return false;
  }

  // 이 단계에서 나올 수 있는 유형 (영어 음성이 없으면 4번은 뺀다)
  function allowedTypes(ctx) {
    return cfgOf(ctx).types.filter((t) => t !== 4 || (ctx.voice && ctx.voice()));
  }

  // 과거형은 3·4학년이 아직 배우지 않아 그림·뜻 문제에서 정답처럼 보이므로 함정에서 뺀다(듣고 쓰기는 그대로)
  const PAST_TENSE = new Set(['ran', 'drew', 'wrote', 'sat', 'drank', 'rode', 'ate', 'swam', 'sang', 'flew', 'made', 'bought', 'wore', 'washed', 'cooked', 'jumped', 'read']);
  // 영어 보기 오답 count개: 같은 학기 다른 단어. 5단계는 철자 비슷한 함정 단어를 최대 2개 섞는다
  function englishWrongs(en, count, ctx) {
    const r = ctx.rnd || Math.random;
    const picked = [];
    if (cfgOf(ctx).trap) {
      const traps = [...new Set(((ctx.similar && ctx.similar[en]) || []).map(norm))] // 소문자로 맞춘 뒤 겹친 단어는 하나만
        .filter((w) => /^[a-z]+$/.test(w) && !clash(en, w, ctx) && !PAST_TENSE.has(w));
      picked.push(...shuffle(traps, r).slice(0, Math.min(RULES.TRAPS, count - 1)));
    }
    const rest = shuffle(others(en, ctx).filter((w) => !picked.includes(w)), r);
    return picked.concat(rest).slice(0, count);
  }

  // 문제 한 개: { en, ko, type, prompt:'en'|'pic'|'ko'|'sound', kind:'ko'|'pic'|'en', options:[영어], answer:정답 칸, traps:[함정 단어] }
  function makeQuestion(en, type, ctx) {
    const r = ctx.rnd || Math.random;
    const cfg = cfgOf(ctx);
    const word = ctx.words.find((w) => w.en === en) || { en, ko: '' };
    let prompt = 'en';
    let kind = 'ko';
    if (type === 2) kind = 'pic';
    else if (type === 3) { prompt = ctx.hasImg(en) && r() < 0.5 ? 'pic' : 'ko'; kind = 'en'; }
    else if (type === 4) { prompt = 'sound'; kind = picOptionsOk(en, ctx) ? 'pic' : 'en'; }
    let wrongs;
    if (kind === 'en') wrongs = englishWrongs(en, cfg.n - 1, ctx);
    else if (kind === 'pic') wrongs = shuffle(others(en, ctx, ctx.hasImg), r).slice(0, cfg.n - 1);
    else wrongs = shuffle(others(en, ctx), r).slice(0, cfg.n - 1);
    const options = shuffle([en, ...wrongs], r);
    const known = new Set(ctx.words.map((w) => w.en));
    return {
      en, ko: word.ko, type, prompt, kind, options,
      answer: options.indexOf(en),
      traps: kind === 'en' ? wrongs.filter((w) => !known.has(w)) : [],
    };
  }

  // 단어 덱: 목록(list)을 섞어 한 바퀴씩 내고, 바퀴가 바뀔 때도 직전 단어(last())가 바로 나오지 않게 한다
  function makeDeck(list, r, last) {
    let deck = [];
    return {
      size: list.length,
      draw() {
        if (!deck.length) {
          deck = shuffle(list, r);
          if (deck.length > 1 && deck[0] === last()) { const t = deck[0]; deck[0] = deck[1]; deck[1] = t; }
        }
        return deck.shift();
      },
    };
  }

  // 문제를 차례로 내 주는 함수를 만든다. 학기 단어를 섞어 한 바퀴씩 내고, 바퀴가 바뀔 때도 직전 단어가 바로 나오지 않게 한다.
  // ctx.picShare(계획 단어가 든 학기): 그림 단어(ctx.hasImg) 덱과 나머지 덱으로 나눠, 3문제마다 1문제(자리는 무작위)를 그림 단어 덱에서 낸다.
  //   한쪽 덱이 비면 다른 쪽에서 낸다. 이렇게 해야 1단계(뜻·그림 유형)에서도 그림 문제가 나온다(결정 9).
  // 유형은 이 단계에서 나올 수 있는 유형을 섞어 고르게 낸다(그 단어로 낼 수 없는 유형이면 낼 수 있는 유형 중에서).
  function createDealer(ctx) {
    const r = ctx.rnd || Math.random;
    let bag = [];
    let last = '';
    const all = ctx.words.map((w) => w.en);
    const share = !!ctx.picShare;
    const picDeck = makeDeck(share ? all.filter((en) => ctx.hasImg(en)) : [], r, () => last);
    const restDeck = makeDeck(share ? all.filter((en) => !ctx.hasImg(en)) : all, r, () => last);
    let slots = [];
    function draw() {
      if (!share) return restDeck.draw();
      if (!slots.length) slots = shuffle([true, false, false], r); // 3문제 중 그림 단어 자리 하나
      const wantPic = slots.shift();
      if ((wantPic && picDeck.size) || !restDeck.size) return picDeck.draw();
      return restDeck.draw();
    }
    return function next() {
      const en = draw();
      const allowed = allowedTypes(ctx);
      const can = allowed.filter((t) => feasible(t, en, ctx));
      if (!bag.length || !bag.some((t) => allowed.includes(t))) bag = shuffle(allowed, r);
      let type;
      const k = bag.findIndex((t) => can.includes(t));
      if (k >= 0) { type = bag[k]; bag.splice(k, 1); } else type = can[Math.floor(r() * can.length)] || 1;
      last = en;
      return makeQuestion(en, type, ctx);
    };
  }

  // 틀린 단어: 소문자 영어를 ,로 (같은 단어는 한 번, 최대 200자, 단어 중간에서 자르지 않음)
  function missedText(list) {
    let out = '';
    for (const w of [...new Set(list)]) {
      const next = out ? out + ',' + w : w;
      if (next.length > 200) break;
      out = next;
    }
    return out;
  }

  global.SpeedQuiz = Object.freeze({
    LEVELS, RULES, shuffle, multiplier, points, bonusAt, feverAt,
    picOptionsOk, feasible, allowedTypes, englishWrongs, makeQuestion, createDealer, missedText,
  });
})(typeof window !== 'undefined' ? window : globalThis);
