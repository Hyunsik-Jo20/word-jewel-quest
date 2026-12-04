// 공통 단어 한 겹 (window.FunEngWords) — 포털·카드 뒤집기·듣고 쓰기·스피드 퀴즈(나중에 보석 게임)가 함께 쓰는 일반 <script>, ES 모듈 아님.
// - spec.md 17.2, 선생님 단어 계획(spec-teacher-words.md) 10장 약속 1~8.
// - 불러오는 순서: config.js → js/lib/records.js → memory/words.js → listen/images.js → 이 파일 → 게임 코드.
// - 게임과 대시보드는 window.WORDS·window.LISTEN_IMAGES·고정 학기 목록을 직접 읽지 않고 이 한 겹만 거친다(약속 2).
//   그래서 words.js에 학기 묶음("5-1" 등)을 더하면 게임 3종·대시보드에 저절로 나타난다.
// - 학기 목록은 window.WORDS의 열쇠(학년-학기, ^[1-6]-[12]$)를 정렬해 만든다. 학기 색은 아래 SET_META 한 곳,
//   학년 묶음('3-4' | '5-6')은 열쇠의 첫 글자(학년)로 계산한다. 따로 저장하지 않는다.
// - 지금 단계(spec 17.8 1단계)는 "기본 단어·학기 목록·기본 그림만" 다룬다.
//   ready()는 바로 끝나고, loadImages()는 아무것도 하지 않으며, status()는 { teacherWords: 0, from: 'none' }이다.
//   선생님 추가 단어(서버)는 아래 addExtra() 자리에 나중에 얹는다.
// - window.WORDS나 window.LISTEN_IMAGES가 없어도 오류 없이 빈 목록으로 동작한다.
(function (global) {
  'use strict';

  var SET_RE = /^[1-6]-[12]$/;         // 학기 열쇠: 학년-학기
  var EXTRA_EN_RE = /^[a-z]{2,12}$/;   // 선생님 추가 단어의 영어 규칙(약속 4-6)
  // 학기 색 (css/clay-theme.css의 .t-* class 이름). 없는 학기는 GRAY
  var SET_META = Object.freeze({
    '3-1': 'yellow', '3-2': 'cobalt', '4-1': 'red', '4-2': 'night',
    '5-1': 'peach', '5-2': 'sky', '6-1': 'lavender', '6-2': 'lime'
  });
  var GRAY = 'gray';
  var BANDS = ['3-4', '5-6']; // 학년 묶음 순서(아래 묶음 → 위 묶음)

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
  // 네 표는 프로토타입 없는 객체: 'constructor'·'__proto__' 같은 글자가 들어와도 Object의 기본 속성을 읽지 않는다
  var sets = Object.create(null);       // 학기 열쇠 → [{ en, ko, emoji, origin, id, set }] (기본 단어 먼저, 그다음 추가 단어)
  var byEn = Object.create(null);       // 영어(소문자) → 위 항목 하나. 영어 단어는 전체에서 하나(약속 8)
  var images = Object.create(null);     // 그림이 있다고 알려진 영어 → true (listen/images.js)
  var teacherImg = Object.create(null); // 영어 → 선생님 그림 주소(data URL). 지금 단계에서는 늘 비어 있다
  var teacherWords = 0;
  var from = 'none';

  function text(v) { return v == null ? '' : String(v).trim(); }
  function gradeOf(key) { return Number(String(key).charAt(0)) || 0; }
  function bandOf(grade) {
    var g = Number(grade);
    return g === 5 || g === 6 ? '5-6' : '3-4'; // 3·4 → '3-4', 5·6 → '5-6', 그 밖(1·2학년 시험 번호, 모름) → '3-4'
  }
  function copy(w) { return { en: w.en, ko: w.ko, emoji: w.emoji, origin: w.origin, id: w.id, set: w.set }; }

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

  // ---- 선생님 추가 단어를 합칠 자리 (spec-teacher-words 약속 4·5, 11.2) ----
  // 지금은 아무도 부르지 않는다. 선생님 단어 작업이 ready() 안에서 서버(GET /api/words)나 캐시(localStorage
  // 'funeng.words.extra')에서 받은 목록을 이 함수로 넘기고, 그림 묶음은 loadImages(key)에서 teacherImg에 채운다.
  // words: [{ id, set:'4-1', en, ko, emoji, img, source, status:'보임', updated }]  (약속 5 모양)
  // 합치는 규칙(순서대로):
  //   1. 기본 단어가 먼저 들어가 있다(loadBuiltin).
  //   2. 상태가 '보임'인 것만 쓴다.
  //   3. 영어가 기본 단어 어딘가에 이미 있으면 새 단어로 넣지 않는다 — 기본 단어가 이긴다.
  //      그 기본 단어에 그림이 없을 때만 선생님 그림을 쓴다(그림만 더하기). 그림 주소는 loadImages가 채운다.
  //   4. 추가 단어끼리 영어가 같으면 먼저 만든(목록에서 앞에 있는) 하나만 쓴다 — 영어 단어는 전체에서 하나(약속 8).
  //   5. 기본 단어에 없는 학기의 추가 단어는 무시한다(v1).
  //   6. 영어가 ^[a-z]{2,12}$가 아니면 무시한다.
  // 돌려주는 값: { added: 새로 넣은 단어 수, imageOnly: 그림만 더할 기본 단어 [{ id, en, img }] }
  function addExtra(words) {
    var added = 0, imageOnly = [];
    (Array.isArray(words) ? words : []).forEach(function (x) {
      if (!x || text(x.status) !== '보임') return;
      var en = text(x.en).toLowerCase(), key = text(x.set), img = text(x.img);
      if (!EXTRA_EN_RE.test(en) || !SET_RE.test(key) || !sets[key]) return;
      var old = byEn[en];
      if (old) {
        if (old.origin === 'builtin' && !images[en] && img) imageOnly.push({ id: text(x.id), en: en, img: img });
        return;
      }
      var w = { en: en, ko: text(x.ko).slice(0, 10), emoji: text(x.emoji), origin: 'teacher', id: text(x.id), set: key };
      byEn[en] = w;
      sets[key].push(w);
      added += 1;
    });
    teacherWords += added;
    return { added: added, imageOnly: imageOnly };
  }

  loadBuiltin();

  // ---- 공개 함수 ----
  function setKeys() { return Object.keys(sets).sort(); }
  function setInfo(key) {
    var list = sets[key] || [];
    var extra = list.filter(function (w) { return w.origin !== 'builtin'; }).length;
    var grade = gradeOf(key);
    return { key: key, grade: grade, term: Number(key.charAt(2)) || 0, band: bandOf(grade), count: list.length, extra: extra, color: SET_META[key] || GRAY };
  }

  var api = {
    // 서버 추가 단어까지 합치면 끝나는 Promise(실패해도 resolve). 지금 단계에서는 바로 끝난다.
    ready: function () { return Promise.resolve(); },
    // [{ key:'3-1', grade:3, term:1, band:'3-4', count:20, extra:0, color:'yellow' }] 학기 순서대로. 단어가 없는 학기는 뺀다.
    // opt.grade(예: 5)를 주면 그 학년만, opt.band('3-4' | '5-6')를 주면 그 묶음만.
    sets: function (opt) {
      opt = opt || {};
      return setKeys().map(setInfo).filter(function (s) {
        if (opt.grade != null && s.grade !== Number(opt.grade)) return false;
        if (opt.band != null && s.band !== String(opt.band)) return false;
        return true;
      });
    },
    // 그 학기 단어(기본 + 추가) [{ en, ko, emoji, origin:'builtin'|'teacher', id, set }] — 고쳐도 한 겹에는 영향 없는 복사본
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
    // '펭귄 🐧' (보석 게임 뜻 표시). 없으면 ''
    meaning: function (en) { var w = byEn[text(en).toLowerCase()]; return w ? (w.ko + ' ' + w.emoji).trim() : ''; },
    status: function () { return { teacherWords: teacherWords, from: from }; },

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
    SET_META: SET_META
  };

  global.FunEngWords = Object.freeze(api);
})(typeof window !== 'undefined' ? window : globalThis);
