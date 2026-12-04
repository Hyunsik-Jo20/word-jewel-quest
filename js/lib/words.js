// 공통 단어 한 겹 (window.FunEngWords) — 포털·카드 뒤집기·보석 게임·듣고 쓰기·스피드 퀴즈가 함께 쓰는 일반 <script>, ES 모듈 아님.
// - spec.md 17.2, 선생님 단어 계획(spec-teacher-words.md) 10장 약속 1~8, 계획 단어 합치기(docs/plans/spec-plan-words-games.md 2장, spec.md 18장).
// - 불러오는 순서: config.js → js/lib/records.js → memory/words.js → listen/images.js → (게임 페이지만) data/word-plan-2022.js → 이 파일 → 게임 코드.
// - 게임과 대시보드는 window.WORDS·window.LISTEN_IMAGES·고정 학기 목록을 직접 읽지 않고 이 한 겹만 거친다(약속 2).
//   그래서 words.js에 학기 묶음("5-1" 등)을 더하면 게임·대시보드에 저절로 나타난다.
// - 학기 목록은 window.WORDS의 열쇠(학년-학기, ^[1-6]-[12]$)를 정렬해 만든다. 학기 색은 아래 SET_META 한 곳,
//   학년 묶음('3-4' | '5-6')은 열쇠의 첫 글자(학년)로 계산한다. 따로 저장하지 않는다.
// - 기본 단어(memory/words.js 160개)는 늘 들어 있다. ready()는 인자 없이 부르면 바로 끝난다(포털: 교사 단어 목록·대시보드).
// - 계획 단어(data/word-plan-2022.js 799개 + 원본 관리자가 고친 값): 게임이 ready({ plan:true })를 부를 때만 합친다.
//   window.WORD_PLAN_2022가 있다는 것만으로는 합치지 않는다(포털 단어 목록 화면도 같은 파일을 불러오기 때문).
//   config.js GAME_WORDS가 "game"이면 합치지 않는다(기본 단어 160개만, 예전과 같음). 값이 없거나 그 밖의 값이면 "plan".
// - 선생님 추가 단어(서버)는 아래 addExtra() 자리에 나중에 얹는다(계획 단어보다 먼저 넣어야 "기본 > 선생님 > 계획"이 지켜진다).
// - window.WORDS나 window.LISTEN_IMAGES가 없어도 오류 없이 빈 목록으로 동작한다.
(function (global) {
  'use strict';

  var SET_RE = /^[1-6]-[12]$/;         // 학기 열쇠: 학년-학기
  var EXTRA_EN_RE = /^[a-z]{2,12}$/;   // 추가 단어(선생님·계획)의 영어 규칙(약속 4-6, 계획 R1)
  // 학기 색 (css/clay-theme.css의 .t-* class 이름). 없는 학기는 GRAY
  var SET_META = Object.freeze({
    '3-1': 'yellow', '3-2': 'cobalt', '4-1': 'red', '4-2': 'night',
    '5-1': 'peach', '5-2': 'sky', '6-1': 'lavender', '6-2': 'lime'
  });
  var GRAY = 'gray';
  var BANDS = ['3-4', '5-6']; // 학년 묶음 순서(아래 묶음 → 위 묶음)

  // ---- 계획 단어 합치기 설정 (spec-plan-words-games.md 2.1·2.2) ----
  var PLAN_FILE = 'data/word-plan-2022.js';      // 기본값(교육과정 799개 학기 배정·뜻)
  var PLAN_WORD_RE = /^[a-z][a-z' -]{0,23}$/;    // 서버·캐시 값 거르기: 서버(server.js)·포털(loadPlan)과 같은 단어 규칙
  var PLAN_SET_RE = /^[3-6]-[12]$/;              // 계획 학기 3-1 ~ 6-2
  var PLAN_KO_MAX = 20;                          // 계획 뜻 글자 수(원본 관리자가 고친 뜻까지)
  var BAD_CHARS_RE = /[<>\u0000-\u001f\u007f]/;  // 이런 글자가 든 뜻은 ''(= 기본 뜻)
  var PLAN_CACHE_KEY = 'funeng.wordplan.v1';     // 고친 값 캐시(localStorage) { at, savedAt, plan }
  var PLAN_CACHE_MS = 10 * 60 * 1000;            // 10분 안에 받은 캐시면 서버에 묻지 않는다
  var PLAN_TIMEOUT = 3000;                       // 캐시가 없을 때 서버를 기다리는 최대 시간(ms)
  var PLAN_ABORT = 20000;                        // 그 요청을 끊는 시간(ms). 3초 뒤에 온 답은 캐시만 채운다
  var PLAN_FILE_TIMEOUT = 8000;                  // 기본값 파일을 동적으로 불러올 때 최대 시간(ms)
  // 게임 제외 목록(결정 5): 교사 단어 목록에는 남고 "게임 제외"로 보인다
  var GAME_SKIP = Object.freeze(['blood', 'dead', 'death', 'die', 'fat', 'fool', 'kill', 'ugly', 'wine']);

  // ---- 사이트 뿌리 주소: …/js/lib/words.js 에서 계산 (memory/·listen/·speed/·jewel/·포털 어디서 불러도 같은 그림 주소) ----
  function scriptSrc() {
    var cur = global.document && global.document.currentScript;
    if (cur && cur.src) return cur.src;
    var list = global.document ? global.document.getElementsByTagName('script') : [];
    for (var i = list.length - 1; i >= 0; i -= 1) {
      if (/(^|\/)js\/lib\/words\.js(\?|#|$)/.test(list[i].src || '')) return list[i].src;
    }
    return '';
  }
  var ROOT = scriptSrc().replace(/js\/lib\/words\.js([?#].*)?$/, '');

  // ---- 상태 ----
  // 표는 프로토타입 없는 객체: 'constructor'·'__proto__' 같은 글자가 들어와도 Object의 기본 속성을 읽지 않는다
  var sets = Object.create(null);       // 학기 열쇠 → [{ en, ko, emoji, origin, id, set }] (기본 단어 먼저, 그다음 추가 단어)
  var byEn = Object.create(null);       // 영어(소문자) → 위 항목 하나. 영어 단어는 전체에서 하나(약속 8)
  var images = Object.create(null);     // 그림이 있다고 알려진 영어 → true (listen/images.js)
  var teacherImg = Object.create(null); // 영어 → 선생님 그림 주소(data URL). 지금 단계에서는 늘 비어 있다
  var teacherWords = 0;
  var from = 'none';
  var planWords = 0;   // 합친 계획 단어 수
  var planFrom = 'off'; // 'off' 합치지 않음(포털·GAME_WORDS "game") | 'none' 기본값 파일 없음 | 'file' 기본값만 | 'cache' 기본값 + 캐시 고친 값 | 'server' 기본값 + 서버 고친 값
  var planJob = null;  // ready({ plan:true })의 Promise(한 번만 합친다)

  function text(v) { return v == null ? '' : String(v).trim(); }
  function own(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }
  function gradeOf(key) { return Number(String(key).charAt(0)) || 0; }
  function bandOf(grade) {
    var g = Number(grade);
    return g === 5 || g === 6 ? '5-6' : '3-4'; // 3·4 → '3-4', 5·6 → '5-6', 그 밖(1·2학년 시험 번호, 모름) → '3-4'
  }
  function copy(w) { return { en: w.en, ko: w.ko, emoji: w.emoji, origin: w.origin, id: w.id, set: w.set }; }
  function noop() {}

  // 기본 단어(window.WORDS) 넣기. 영어는 앞뒤 빈칸을 빼고 소문자로 맞춘다.
  // 기본 단어는 게임마다 해 오던 대로 넓게 받는다(빈 영어만 뺌). 듣고 쓰기·스피드 퀴즈는 a~z만 쓰는 지금 거름을 그대로 둔다.
  function loadBuiltin() {
    var W = global.WORDS && typeof global.WORDS === 'object' ? global.WORDS : {};
    Object.keys(W).filter(function (k) { return SET_RE.test(k) && Array.isArray(W[k]); }).sort().forEach(function (key) {
      var list = [];
      W[key].forEach(function (row) {
        if (!Array.isArray(row)) return;
        var en = text(row[0]).toLowerCase();
        if (!en || byEn[en]) return; // 같은 영어가 또 있으면 처음 것만(약속 8)
        var w = { en: en, ko: text(row[1]), emoji: text(row[2]), origin: 'builtin', id: '', set: key };
        byEn[en] = w;
        list.push(w);
      });
      if (list.length) sets[key] = list;
    });
    var imgs = Array.isArray(global.LISTEN_IMAGES) ? global.LISTEN_IMAGES : [];
    imgs.forEach(function (w) { var en = text(w).toLowerCase(); if (en) images[en] = true; });
  }

  // ---- 추가 단어를 합칠 자리 (선생님 단어: spec-teacher-words 약속 4·5, 11.2 / 계획 단어: spec-plan-words-games 2.3) ----
  // 선생님 단어는 아직 아무도 부르지 않는다. 선생님 단어 작업이 ready() 안에서 서버(GET /api/words)나 캐시(localStorage
  // 'funeng.words.extra')에서 받은 목록을 이 함수로 넘기고, 그림 묶음은 loadImages(key)에서 teacherImg에 채운다.
  // words: [{ id, set:'4-1', en, ko, emoji, img, source, status:'보임', updated }]  (약속 5 모양)
  // opt.origin === 'plan'이면 계획 단어: words는 [{ en, set, ko }], '보임' 검사를 하지 않고 뜻은 20자까지, 이모지·그림 없음.
  // 합치는 규칙(순서대로):
  //   1. 기본 단어가 먼저 들어가 있다(loadBuiltin).
  //   2. 선생님 단어는 상태가 '보임'인 것만 쓴다.
  //   3. 영어가 이미 있으면 새 단어로 넣지 않는다 — 기본 단어가 이긴다(먼저 넣은 쪽이 이긴다: 기본 > 선생님 > 계획).
  //      선생님 단어는 그 기본 단어에 그림이 없을 때만 선생님 그림을 쓴다(그림만 더하기). 그림 주소는 loadImages가 채운다.
  //   4. 추가 단어끼리 영어가 같으면 먼저 만든(목록에서 앞에 있는) 하나만 쓴다 — 영어 단어는 전체에서 하나(약속 8).
  //   5. 기본 단어에 없는 학기의 추가 단어는 무시한다(v1).
  //   6. 영어가 ^[a-z]{2,12}$가 아니면 무시한다.
  //   7. 계획 단어는 뜻이 비면 무시한다.
  // 돌려주는 값: { added: 새로 넣은 단어 수, imageOnly: 그림만 더할 기본 단어 [{ id, en, img }] }
  function addExtra(words, opt) {
    var isPlan = !!(opt && opt.origin === 'plan');
    var added = 0, imageOnly = [];
    (Array.isArray(words) ? words : []).forEach(function (x) {
      if (!x || (!isPlan && text(x.status) !== '보임')) return;
      var en = text(x.en).toLowerCase(), key = text(x.set), img = isPlan ? '' : text(x.img);
      if (!EXTRA_EN_RE.test(en) || !SET_RE.test(key) || !sets[key]) return;
      var old = byEn[en];
      if (old) {
        if (!isPlan && old.origin === 'builtin' && !images[en] && img) imageOnly.push({ id: text(x.id), en: en, img: img });
        return;
      }
      var ko = text(x.ko).slice(0, isPlan ? PLAN_KO_MAX : 10);
      if (isPlan && !ko) return;
      var w = isPlan
        ? { en: en, ko: ko, emoji: '', origin: 'plan', id: '', set: key }
        : { en: en, ko: ko, emoji: text(x.emoji), origin: 'teacher', id: text(x.id), set: key };
      byEn[en] = w;
      sets[key].push(w);
      added += 1;
    });
    if (isPlan) planWords += added; else teacherWords += added;
    return { added: added, imageOnly: imageOnly };
  }

  loadBuiltin();

  // ---- 뜻 겹침 (spec-plan-words-games 2.3·3.5) ----
  // 뜻을 쉼표로 나누고, 괄호 속과 빈칸을 뺀 조각. '그(정해진 것)' → ['그'], '너, 당신' → ['너', '당신']
  var pieceMemo = Object.create(null);
  function koPieces(ko) {
    var k = text(ko);
    if (own(pieceMemo, k)) return pieceMemo[k];
    var out = k.split(',').map(function (s) { return s.replace(/\([^)]*\)/g, '').replace(/\s+/g, ''); }).filter(Boolean);
    pieceMemo[k] = out;
    return out;
  }
  // 두 뜻이 겹치는가: 조각이 하나라도 같으면 true. 예: '보다'='보다', '좋은, 괜찮은'과 '좋은, 멋진'
  function sameMeaning(a, b) {
    var A = koPieces(a);
    if (!A.length) return false;
    var B = koPieces(b);
    for (var i = 0; i < A.length; i += 1) if (B.indexOf(A[i]) >= 0) return true;
    return false;
  }

  // ---- 계획 단어 게임 제외 규칙 (spec-plan-words-games 2.2 R1~R5) ----
  // '' (게임에 넣음) | 'format' R1 영어 모양 | 'dup' R2 이미 있는 단어(기본·선생님) | 'plural' R3 기본 단어의 복수형 원형 |
  // 'same-meaning' R4 같은 학기 기본 단어와 뜻 글자가 같음 | 'skip' R5 게임 제외 목록.
  // R6(기본 단어가 없는 학기)·R7(뜻 없음)은 합칠 때 따로 본다. 교사 단어 목록(포털)의 "게임 제외" 표시도 이 함수를 쓴다.
  function planRule(en, set, ko) {
    en = text(en);
    if (!EXTRA_EN_RE.test(en)) return 'format';
    var old = byEn[en];
    if (old && old.origin !== 'plan') return 'dup';
    var s1 = byEn[en + 's'], s2 = byEn[en + 'es'];
    if ((s1 && s1.origin === 'builtin') || (s2 && s2.origin === 'builtin')) return 'plural';
    var key = text(set), k = text(ko);
    if (k && sets[key] && sets[key].some(function (w) { return w.origin === 'builtin' && w.ko === k; })) return 'same-meaning';
    if (GAME_SKIP.indexOf(en) >= 0) return 'skip';
    return '';
  }

  // ---- 계획 단어 합치기 (spec-plan-words-games 2.1) ----
  function gameWordsMode() {
    var c = global.FUNENG_CONFIG || {};
    return text(c.GAME_WORDS).toLowerCase() === 'game' ? 'game' : 'plan';
  }
  // 끝의 / 와 실수로 붙인 /api 는 지운다. http(s) 주소가 아니면 '' (js/services/sheet/words.js normalizeUrl과 같음)
  function normalizeUrl(value) {
    var u = text(value).replace(/^["']|["']$/g, '');
    u = u.replace(/\/+$/, '').replace(/\/api(\/health)?$/i, '').replace(/\/+$/, '');
    return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
  }
  function requestUrl() { return normalizeUrl((global.FUNENG_CONFIG || {}).WORD_REQUEST_URL); }
  function isPlanObj(p) { return !!p && typeof p === 'object' && !Array.isArray(p); }

  // 기본값 파일 → { 단어: [학기, 뜻] } (프로토타입 없는 표, 모양이 맞는 줄만) | null
  function cleanBase(p) {
    if (!isPlanObj(p)) return null;
    var out = Object.create(null), n = 0;
    Object.keys(p).forEach(function (en) {
      var v = p[en];
      if (!Array.isArray(v) || !PLAN_SET_RE.test(text(v[0]))) return;
      out[en] = [text(v[0]), typeof v[1] === 'string' ? v[1].trim() : ''];
      n += 1;
    });
    return n ? out : null;
  }
  // 기본값: window.WORD_PLAN_2022. 없으면 사이트 뿌리의 data/word-plan-2022.js를 불러 본다. 그것도 안 되면 null(계획 단어 없이)
  function loadPlanFile() {
    if (isPlanObj(global.WORD_PLAN_2022)) return Promise.resolve(cleanBase(global.WORD_PLAN_2022));
    var doc = global.document;
    if (!doc || !ROOT) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        resolve(cleanBase(global.WORD_PLAN_2022));
      };
      try {
        var s = doc.createElement('script');
        s.onload = finish;
        s.onerror = finish;
        s.src = ROOT + PLAN_FILE;
        (doc.head || doc.documentElement).appendChild(s);
        setTimeout(finish, PLAN_FILE_TIMEOUT);
      } catch (e) { finish(); }
    });
  }

  // 서버·캐시의 고친 값 다시 거르기 (포털 loadPlan과 같은 규칙 + 기본값 파일에 있는 단어만)
  // → { 단어: [학기, 뜻('' = 기본 뜻)] }
  function cleanFixes(raw, base) {
    var out = Object.create(null);
    if (!isPlanObj(raw)) return out;
    Object.keys(raw).forEach(function (w) {
      if (!PLAN_WORD_RE.test(w) || !own(base, w)) return;
      var v = raw[w];
      if (!Array.isArray(v) || !PLAN_SET_RE.test(String(v[0]))) return;
      var ko = typeof v[1] === 'string' ? v[1].trim().slice(0, PLAN_KO_MAX) : '';
      out[w] = [String(v[0]), BAD_CHARS_RE.test(ko) ? '' : ko];
    });
    return out;
  }
  function plainFixes(fixes) {
    var o = {};
    Object.keys(fixes).forEach(function (w) { o[w] = fixes[w].slice(); });
    return o;
  }
  // 캐시 읽기 → { savedAt, fixes } | null (모양이 틀리거나 미래 시각이면 null)
  function readCache(base) {
    try {
      var c = JSON.parse(global.localStorage.getItem(PLAN_CACHE_KEY));
      if (!c || typeof c !== 'object' || !isPlanObj(c.plan)) return null;
      var savedAt = Number(c.savedAt);
      if (!isFinite(savedAt) || savedAt <= 0 || savedAt > Date.now() + 60000) return null;
      return { savedAt: savedAt, fixes: cleanFixes(c.plan, base) };
    } catch (e) { return null; }
  }
  function writeCache(at, fixes) {
    try {
      global.localStorage.setItem(PLAN_CACHE_KEY, JSON.stringify({ at: at, savedAt: Date.now(), plan: plainFixes(fixes) }));
    } catch (e) { /* 캐시 없이 */ }
  }
  // GET {WORD_REQUEST_URL}/api/word-plan → 고친 값(거른 것) | null. 받으면 캐시에 적는다. 404·500·연결 끊김·3초 넘김은 null.
  // 3초가 넘어도 요청은 끊지 않는다(PLAN_ABORT까지): 늦게라도 받으면 캐시만 채워 다음 페이지부터 반영된다(잠들었던 서버)
  function fetchFixes(base, url) {
    if (typeof global.fetch !== 'function') return Promise.resolve(null);
    var ctrl = typeof global.AbortController === 'function' ? new global.AbortController() : null;
    var stop = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) { /* 무시 */ } }, PLAN_ABORT) : 0;
    var timer = 0;
    var req;
    try {
      req = global.fetch(url + '/api/word-plan', { cache: 'no-store', credentials: 'omit', signal: ctrl ? ctrl.signal : undefined });
    } catch (e) {
      req = Promise.reject(e);
    }
    req = Promise.resolve(req)
      .then(function (res) { return res && res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || data.ok !== true || !isPlanObj(data.plan)) return null;
        var fixes = cleanFixes(data.plan, base);
        writeCache(typeof data.at === 'string' ? data.at.slice(0, 40) : '', fixes);
        return fixes;
      })
      .then(function (v) { clearTimeout(stop); return v; }, function () { clearTimeout(stop); return null; });
    var limit = new Promise(function (resolve) { timer = setTimeout(function () { resolve(null); }, PLAN_TIMEOUT); });
    return Promise.race([req, limit]).then(function (v) { clearTimeout(timer); return v; });
  }
  // 고친 값 고르기 → { fixes, from:'file'|'cache'|'server' }
  // 10분 안 캐시 → 그것만 / 오래된 캐시 → 그것으로 바로 합치고 뒤에서 서버에 물어 캐시만 갱신(다음 페이지부터 반영) /
  // 캐시 없음 → 서버를 최대 3초 기다림. WORD_REQUEST_URL이 비어 있으면 묻지 않는다(기본값만)
  function readFixes(base) {
    var url = requestUrl();
    if (!url) return Promise.resolve({ fixes: null, from: 'file' });
    var cache = readCache(base);
    if (cache) {
      if (Date.now() - cache.savedAt >= PLAN_CACHE_MS) fetchFixes(base, url).then(noop, noop);
      return Promise.resolve({ fixes: cache.fixes, from: 'cache' });
    }
    return fetchFixes(base, url).then(function (fixes) {
      return fixes ? { fixes: fixes, from: 'server' } : { fixes: null, from: 'file' };
    });
  }
  // 학기 = 고친 학기 || 기본 학기, 뜻 = 고친 뜻 || 기본 뜻. R1~R7로 거른 목록(파일 순서 = 알파벳순)
  function planList(base, fixes) {
    var list = [];
    Object.keys(base).forEach(function (en) {
      var d = base[en], f = fixes && own(fixes, en) ? fixes[en] : null;
      var set = (f && f[0]) || d[0];
      var ko = text((f && f[1]) || d[1]).slice(0, PLAN_KO_MAX);
      if (planRule(en, set, ko)) return;  // R1~R5
      if (!sets[set] || !ko) return;      // R6 기본 단어가 없는 학기, R7 뜻 없음
      list.push({ en: en, set: set, ko: ko });
    });
    return list;
  }
  function mergePlan() {
    if (gameWordsMode() === 'game') { planFrom = 'off'; return Promise.resolve(); }
    return loadPlanFile().then(function (base) {
      if (!base) { planFrom = 'none'; return undefined; }
      return readFixes(base).then(function (r) {
        addExtra(planList(base, r.fixes), { origin: 'plan' });
        planFrom = r.from;
      });
    });
  }

  // ---- 공개 함수 ----
  function setKeys() { return Object.keys(sets).sort(); }
  function setInfo(key) {
    var list = sets[key] || [];
    var extra = 0, plan = 0;
    list.forEach(function (w) { if (w.origin === 'teacher') extra += 1; else if (w.origin === 'plan') plan += 1; });
    var grade = gradeOf(key);
    return { key: key, grade: grade, term: Number(key.charAt(2)) || 0, band: bandOf(grade), count: list.length, extra: extra, plan: plan, color: SET_META[key] || GRAY };
  }

  var api = {
    // 단어가 준비되면 끝나는 Promise(실패해도 resolve). 인자 없이 부르면 바로 끝난다(이미 계획 단어를 합치는 중이면 그 Promise).
    // opt.plan === true(게임 페이지): 계획 단어를 한 번만 합치고, 두 번째부터는 같은 Promise를 돌려준다.
    ready: function (opt) {
      if (opt && opt.plan === true && !planJob) planJob = mergePlan().then(noop, noop);
      return planJob || Promise.resolve();
    },
    // [{ key:'3-1', grade:3, term:1, band:'3-4', count:102, extra:0, plan:82, color:'yellow' }] 학기 순서대로. 단어가 없는 학기는 뺀다.
    // count: 합친 단어 수, extra: 선생님 추가 단어 수, plan: 계획 단어 수.
    // opt.grade(예: 5)를 주면 그 학년만, opt.band('3-4' | '5-6')를 주면 그 묶음만.
    sets: function (opt) {
      opt = opt || {};
      return setKeys().map(setInfo).filter(function (s) {
        if (opt.grade != null && s.grade !== Number(opt.grade)) return false;
        if (opt.band != null && s.band !== String(opt.band)) return false;
        return true;
      });
    },
    // 그 학기 단어(기본 → 추가) [{ en, ko, emoji, origin:'builtin'|'teacher'|'plan', id, set }] — 고쳐도 한 겹에는 영향 없는 복사본
    list: function (key) { return (sets[key] || []).map(copy); },
    // 영어 하나 → 위 모양 하나 | null
    find: function (en) { var w = byEn[text(en).toLowerCase()]; return w ? copy(w) : null; },
    // 그림이 있다고 알려진 단어인가 (선생님 그림 또는 listen/images.js)
    hasImage: function (en) { en = text(en).toLowerCase(); return !!(teacherImg[en] || images[en]); },
    // 그 학기의 선생님 그림 묶음 받기(학기를 고를 때 게임이 부름). 지금 단계에서는 아무것도 하지 않는다.
    loadImages: function () { return Promise.resolve(); },
    // 그림 주소 | null : 선생님 그림(data URL) > 기본 그림 '<사이트 뿌리>/memory/images/<en>.png' (그림이 있다고 알려진 단어만)
    // 카드 뒤집기는 기본 그림에 한해 지금처럼 여러 확장자(png·jpg·webp …)를 직접 시도한다(약속 3).
    imageUrl: function (en) {
      en = text(en).toLowerCase();
      if (teacherImg[en]) return teacherImg[en];
      return images[en] ? ROOT + 'memory/images/' + encodeURIComponent(en) + '.png' : null;
    },
    // '펭귄 🐧' (보석 게임 뜻 표시). 계획 단어는 이모지가 없어 뜻만. 없으면 ''
    meaning: function (en) { var w = byEn[text(en).toLowerCase()]; return w ? (w.ko + ' ' + w.emoji).trim() : ''; },
    // { teacherWords, from, planWords, planFrom:'off'|'none'|'file'|'cache'|'server' }
    status: function () { return { teacherWords: teacherWords, from: from, planWords: planWords, planFrom: planFrom }; },
    // 두 뜻이 겹치는가(쉼표로 나눈 조각 중 괄호 속·빈칸을 뺀 것이 하나라도 같음). 한 판·한 문제에 함께 내지 않을 때 쓴다
    sameMeaning: sameMeaning,
    // 계획 단어 게임 제외 이유: '' | 'format' | 'dup' | 'plural' | 'same-meaning' | 'skip' (위 planRule)
    planRule: planRule,

    // ---- 학년 묶음 (spec 17.2 덧붙임) ----
    // 단어가 있는 묶음 ['3-4', '5-6'] (하나뿐이면 게임이 묶음 단추를 숨긴다)
    bands: function () {
      var have = {};
      setKeys().forEach(function (k) { have[bandOf(gradeOf(k))] = true; });
      return BANDS.filter(function (b) { return have[b]; });
    },
    bandOf: bandOf,
    // 처음 열 학기: 3~8월 → 1학기, 9~2월 → 2학기 (한국 시간). 예: 5학년 + 12월 → '5-2'
    // 그 학기가 없으면 그 묶음의 첫 학기, 학년을 모르면(또는 그 묶음에 단어가 없으면) 전체 첫 학기. 학기가 하나도 없으면 ''
    suggestSet: function (grade, date) {
      var keys = setKeys();
      if (!keys.length) return '';
      var g = Number(grade);
      if (!(g >= 1 && g <= 6 && Math.floor(g) === g)) return keys[0];
      var d = date == null ? new Date() : new Date(date);
      if (isNaN(d.getTime())) d = new Date();
      var month = new Date(d.getTime() + 9 * 3600 * 1000).getUTCMonth() + 1;
      var key = g + '-' + (month >= 3 && month <= 8 ? 1 : 2);
      if (sets[key]) return key;
      var band = bandOf(g);
      var inBand = keys.filter(function (k) { return bandOf(gradeOf(k)) === band; });
      return inBand.length ? inBand[0] : keys[0];
    },
    // 듣고 쓰기 영어 오답 후보 학기 = 그 학기의 묶음 + 아래 묶음. '3-1' → 3·4학년 학기, '5-1' → 3~6학년 학기 전부.
    // 모르는 학기면 전체 학기
    poolKeys: function (key) {
      var keys = setKeys();
      if (!sets[key]) return keys;
      var top = BANDS.indexOf(bandOf(gradeOf(key)));
      return keys.filter(function (k) { return BANDS.indexOf(bandOf(gradeOf(k))) <= top; });
    },
    SET_META: SET_META,
    GAME_SKIP: GAME_SKIP
  };

  global.FunEngWords = Object.freeze(api);
})(typeof window !== 'undefined' ? window : globalThis);
