// 게임 기록 보내기 (포털·카드 뒤집기·보석 게임·듣고 쓰기·스피드 퀴즈가 함께 쓰는 일반 <script>, ES 모듈 아님).
// - 불러오는 순서: config.js → 이 파일 → 게임 코드. window.FunEngRecords 하나만 만든다.
// - 서버 주소(RECORD_URL)가 비어 있으면 아무것도 보내지 않는다(체험 모드). 기록은 이 기기 기록에만 남긴다.
// - 이 앱이 열린 주소가 config.js의 RECORD_SITE와 다르면(복제한 다른 사이트, 내 컴퓨터 등) 서버 주소가 있어도 체험 모드다. locked()로 알 수 있다.
// - 보낼 기록은 이 기기(localStorage) 대기열에 먼저 넣고 보낸다. 인터넷이 끊기면 다음에 다시 보낸다(최대 300줄).
// - 학생 정보는 학년·반·번호(학생 ID '4-2-07')뿐이다. 이름·계정은 받지도 보내지도 않는다.
// 서버 API: server/aistudio/server.js (POST /api/record, GET /api/player, /api/rank, /api/records, /api/health)
(function (global) {
  'use strict';

  var ID_RE = /^([1-6])-(\d{1,2})-(\d{2})$/;
  var GAMES = ['memory', 'jewel', 'listen', 'speed']; // 서버 server/aistudio/server.js의 GAMES와 같게
  var QUEUE_KEY = 'funeng.records.queue';     // 아직 못 보낸 기록
  var PARK_KEY = 'funeng.records.parked';    // 서버가 아직 모르는 게임의 기록(서버 재배포 뒤 다시 보냄)
  var parkedRestored = false;
  var HISTORY_KEY = 'funeng.records.history'; // 이 기기에서 한 기록(게임 선택 화면의 내 기록)
  var MAX_ROWS = 300;
  var POST_TIMEOUT = 20000; // 서버가 잠들어 있다 깨어날 때(콜드 스타트)를 생각해 넉넉히
  var GET_TIMEOUT = 15000;

  var urlOverride = '';
  var memory = {}; // localStorage를 못 쓸 때(사생활 보호 모드 등) 메모리에만 기억

  // ---- 저장 ----
  function readList(key) {
    try {
      var raw = global.localStorage.getItem(key);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return Array.isArray(memory[key]) ? memory[key].slice() : [];
    }
  }
  function writeList(key, list) {
    var trimmed = list.length > MAX_ROWS ? list.slice(list.length - MAX_ROWS) : list;
    memory[key] = trimmed.slice();
    try { global.localStorage.setItem(key, JSON.stringify(trimmed)); } catch (e) { /* 메모리에만 기억 */ }
  }

  // ---- 서버 주소 ----
  // 끝의 / 와 실수로 붙인 /api, /api/health 는 지운다. http(s) 주소가 아니면 '' (체험 모드)
  function normalizeUrl(value) {
    var u = String(value == null ? '' : value).trim().replace(/^["']|["']$/g, '');
    u = u.replace(/\/+$/, '').replace(/\/api(\/health)?$/i, '').replace(/\/+$/, '');
    return /^https?:\/\/[^\s]+$/i.test(u) ? u : '';
  }
  // 잠금을 보기 전의 서버 주소 (memory/config.js 같은 덮어쓰기 주소가 먼저)
  function rawUrl() {
    if (urlOverride) return urlOverride;
    var cfg = global.FUNENG_CONFIG || {};
    return normalizeUrl(cfg.RECORD_URL);
  }

  // ---- 기록 주소 잠금 (config.js의 RECORD_SITE) ----
  // 템플릿으로 복제한 다른 학교 사이트에서 원본 선생님 시트로 기록이 가지 않게 한다.
  // 이 앱이 열린 주소(호스트+경로)가 RECORD_SITE로 시작하고, 그 다음 글자가 없거나 '/'일 때만 기록을 보낸다.
  //   예) RECORD_SITE 'hyunsik-jo20.github.io/word-jewel-quest'
  //       통과: hyunsik-jo20.github.io/word-jewel-quest/ , .../word-jewel-quest/memory/index.html
  //       잠금: hyunsik-jo20.github.io/word-jewel-quest-copy/ , 다른아이디.github.io/... , localhost, file:
  // RECORD_SITE가 비어 있으면 잠금 없음.
  function normalizeSite(value) {
    return String(value == null ? '' : value).trim().replace(/^["']|["']$/g, '').trim()
      .toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  }
  function currentSite() {
    try {
      var loc = global.location || {};
      return (String(loc.host || '') + String(loc.pathname || '')).toLowerCase();
    } catch (e) {
      return '';
    }
  }
  function siteAllowed(site, here) {
    if (!site) return true;
    if (here.slice(0, site.length) !== site) return false;
    var next = here.charAt(site.length);
    return next === '' || next === '/';
  }
  // 서버 주소는 있는데 이 사이트 주소가 RECORD_SITE와 달라 보내지 않는 중이면 true
  function locked() {
    if (!rawUrl()) return false;
    var cfg = global.FUNENG_CONFIG || {};
    return !siteAllowed(normalizeSite(cfg.RECORD_SITE), currentSite());
  }

  function url() {
    return locked() ? '' : rawUrl();
  }
  // 카드 뒤집기의 memory/config.js처럼 게임마다 따로 정한 주소가 있으면 그 주소를 쓴다
  function configure(options) {
    urlOverride = normalizeUrl(options && options.url);
  }

  // ---- 학생 ID: '학년-반-번호(두 자리)' 예: 4-2-07 ----
  function parseStudent(id) {
    var m = ID_RE.exec(String(id == null ? '' : id).trim());
    if (!m) return null;
    var grade = Number(m[1]), cls = Number(m[2]), num = Number(m[3]);
    if (cls < 1 || num < 1) return null;
    return { student: grade + '-' + cls + '-' + String(num).padStart(2, '0'), grade: grade, cls: cls, num: num };
  }
  function makeStudentId(grade, cls, num) {
    var s = parseStudent(Number(grade) + '-' + Number(cls) + '-' + String(Number(num)).padStart(2, '0'));
    return s ? s.student : '';
  }
  function isStudentId(id) { return parseStudent(id) !== null; }
  function label(id) {
    var s = parseStudent(id);
    return s ? s.grade + '학년 ' + s.cls + '반 ' + s.num + '번' : String(id == null ? '' : id);
  }

  // ---- 시각: 한국 시간 ISO (예: 2026-12-01T09:12:00+09:00) ----
  function kstIso(date) {
    var d = date instanceof Date ? date : new Date();
    return new Date(d.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 19) + '+09:00';
  }

  function randomId() {
    var s = '';
    try {
      var a = new Uint32Array(3);
      global.crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i += 1) s += a[i].toString(36);
    } catch (e) {
      s = Date.now().toString(36) + Math.random().toString(36).slice(2);
    }
    return s.slice(0, 24).padEnd(12, '0');
  }

  function int(v, min, max) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) n = 0;
    return Math.min(max, Math.max(min, n));
  }
  function text(v, max, re) {
    var s = String(v == null ? '' : v).trim().slice(0, max);
    return re && !re.test(s) ? '' : s;
  }

  // 게임이 넘긴 값 → 기록 한 줄 (모양: spec 14장, server/aistudio/server.js와 같음). 학생 ID가 틀리면 null
  function build(f) {
    f = f || {};
    var s = parseStudent(f.student);
    if (!s) return null;
    if (GAMES.indexOf(f.game) < 0) return null;
    return {
      student: s.student, grade: s.grade, cls: s.cls, num: s.num,
      game: f.game,
      sem: text(f.sem, 5, /^([1-6]-[12])?$/),
      level: int(f.level, 0, 999),
      mission: text(f.mission, 40, /^[A-Za-z0-9_-]*$/),
      words: text(f.words, 80, /^[A-Za-z& ]*$/).toUpperCase(),
      score: int(f.score, 0, 1000000),
      cleared: f.cleared === true,
      seconds: int(f.seconds, 0, 86400),
      moves: int(f.moves, 0, 100000),
      // 놓친 단어(듣고 쓰기)·틀린 단어(스피드 퀴즈): 소문자 영어 단어를 ,로 이음. 최대 200자
      missed: text(String(f.missed == null ? '' : f.missed).toLowerCase(), 200, /^[a-z ,]*$/),
      ts: kstIso(new Date()),
      rid: randomId() // 같은 기록을 두 번 보냈을 때 서버가 한 번만 적도록
    };
  }

  // ---- 보내기 ----
  function fetchWithTimeout(resource, init, ms) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : 0;
    if (ctrl) init.signal = ctrl.signal;
    return fetch(resource, init).then(function (res) {
      clearTimeout(timer);
      return res;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  // 기록 한 줄 남기기. 서버 주소가 있으면 대기열에 넣고 보낸다. 학생 ID가 틀리면 false.
  function send(fields) {
    var rec = build(fields);
    if (!rec) return false;
    var history = readList(HISTORY_KEY);
    history.push(rec);
    writeList(HISTORY_KEY, history);
    if (!url()) return true; // 체험 모드: 보내지 않는다
    var queue = readList(QUEUE_KEY);
    queue.push(rec);
    writeList(QUEUE_KEY, queue);
    flush();
    return true;
  }

  var flushing = false;
  // 대기열을 앞에서부터 하나씩 보낸다. 서버가 받았다고 답한 줄만 지운다.
  // 여러 화면(포털·게임 iframe)이 같은 대기열을 함께 쓰므로, 되도록 한 화면만 보내도록 잠근다.
  function flush() {
    var base = url();
    if (base && !parkedRestored) {
      // 화면을 열 때 한 번: 보관해 둔(서버가 몰랐던) 기록을 대기열 뒤에 다시 넣는다
      parkedRestored = true;
      var parked = readList(PARK_KEY);
      if (parked.length) {
        writeList(PARK_KEY, []);
        writeList(QUEUE_KEY, readList(QUEUE_KEY).concat(parked).slice(-300));
      }
    }
    if (!base || flushing || !readList(QUEUE_KEY).length) return Promise.resolve();
    flushing = true;
    var run = function () { return drain(base); };
    var job;
    try {
      job = global.navigator && global.navigator.locks && global.navigator.locks.request
        ? global.navigator.locks.request('funeng-records-send', { ifAvailable: true }, function (lock) { return lock ? run() : null; })
        : run();
    } catch (e) {
      job = run();
    }
    return Promise.resolve(job).catch(function () { /* 인터넷이 끊기면 다음에 다시 보냄 */ })
      .then(function () { flushing = false; });
  }
  function drain(base) {
    var queue = readList(QUEUE_KEY);
    if (!queue.length) return Promise.resolve();
    var rec = queue[0];
    if (!rec || !isStudentId(rec.student)) { // 망가진 줄은 버린다
      writeList(QUEUE_KEY, queue.slice(1));
      return drain(base);
    }
    return fetchWithTimeout(base + '/api/record', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // text/plain이라 CORS 사전 요청이 없다
      body: JSON.stringify(rec)
    }, POST_TIMEOUT).then(function (res) {
      // 저장됨(2xx) 또는 값이 잘못돼 다시 보내도 안 되는 줄(400)만 대기열에서 뺀다.
      // 서버가 바쁘거나(429) 오류(5xx)면 남겨 두고 잠시 뒤 다시 보낸다.
      if (!(res.ok || res.status === 400)) { retryLater(); return; }
      var drop = function () {
        // 그 사이 다른 화면이 대기열을 바꿨을 수 있으니 다시 읽어서 이 줄만 뺀다
        writeList(QUEUE_KEY, readList(QUEUE_KEY).filter(function (r) { return !r || r.rid !== rec.rid; }));
      };
      if (res.status !== 400) { drop(); return drain(base); }
      // 400 중 BAD_GAME은 '서버가 아직 이 게임을 모름'(새 게임을 넣고 서버를 다시 배포하기 전).
      // 버리지 않고 따로 보관했다가 다음에 화면을 열 때 다시 보낸다. 다른 줄은 막지 않는다.
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (j && j.error === 'BAD_GAME') {
          var parked = readList(PARK_KEY); parked.push(rec);
          writeList(PARK_KEY, parked.slice(-300));
        }
        drop();
        return drain(base);
      });
    }, function (err) { retryLater(); throw err; });
  }
  var retryTimer = 0;
  function retryLater() {
    if (retryTimer) return;
    retryTimer = setTimeout(function () { retryTimer = 0; flush(); }, 30000);
  }

  // 읽기 요청. 서버가 준 JSON을 그대로 돌려준다({ ok:false, error }도 그대로).
  // 연결 실패는 Error(code 'NETWORK'), JSON이 아니면 code 'BAD_RESPONSE', 주소가 없으면 code 'DISABLED'
  function get(path, params, options) {
    var base = url();
    var fail = function (code) { var e = new Error(code); e.code = code; return e; };
    if (!base) return Promise.reject(fail('DISABLED'));
    var qs = new URLSearchParams();
    Object.keys(params || {}).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') qs.set(k, String(params[k]));
    });
    var full = base + path + (String(qs) ? '?' + qs : '');
    var ms = (options && options.timeout) || GET_TIMEOUT;
    return fetchWithTimeout(full, { method: 'GET', cache: 'no-store' }, ms)
      .catch(function () { throw fail('NETWORK'); })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (!data || typeof data !== 'object') throw fail('BAD_RESPONSE');
          return data;
        });
      });
  }

  // 이 기기에서 한 기록 (studentId를 주면 그 학생 것만)
  function history(studentId) {
    var list = readList(HISTORY_KEY).filter(function (r) { return r && isStudentId(r.student); });
    return studentId ? list.filter(function (r) { return r.student === studentId; }) : list;
  }
  function pendingCount() { return readList(QUEUE_KEY).length; }

  global.FunEngRecords = Object.freeze({
    configure: configure,
    url: url,
    enabled: function () { return Boolean(url()); },
    locked: locked,
    parseStudent: parseStudent,
    makeStudentId: makeStudentId,
    isStudentId: isStudentId,
    label: label,
    kstIso: kstIso,
    send: send,
    flush: flush,
    get: get,
    history: history,
    pendingCount: pendingCount
  });

  // 못 보낸 기록이 남아 있으면: 화면을 연 직후, 인터넷이 다시 연결됐을 때, 1분마다 다시 보낸다
  if (typeof global.addEventListener === 'function') {
    global.addEventListener('online', function () { flush(); });
  }
  setTimeout(function () { flush(); }, 1500);
  setInterval(function () { flush(); }, 60000);
})(window);
