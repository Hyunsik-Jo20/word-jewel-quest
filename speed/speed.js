// 스피드 퀴즈 (Speed Quiz) — spec 16장, instructions/09-build-speed-quiz.md
// 60초 동안 가운데 문제 카드를 보고 아래 보기 중 알맞은 것을 빨리 고른다. 연속 정답이면 콤보 배수·보너스 시간·피버 타임.
// 불러오는 순서: ../config.js → ../js/lib/records.js → ../memory/words.js → ../listen/similar.js → ../listen/images.js → ../data/word-plan-2022.js → ../js/lib/words.js → quiz.js → 이 파일
// 단어·학기 목록·그림 있음 표시는 공통 단어 한 겹(window.FunEngWords)에서만 읽는다(spec 17.2). words.js·images.js를 직접 읽지 않는다.
// 학기 단어 = 게임 단어 20개 + 계획 단어(FunEngWords.ready({ plan:true }), spec 18장). 계획 단어가 든 학기는 3문제마다 1문제를 그림 단어로 내고,
// 뜻이 겹치는 단어는 한 문제의 보기에 함께 넣지 않는다. 계획 단어(그림 없음)는 영어→뜻·뜻→영어·소리→영어 유형으로만 나온다.
(function () {
'use strict';

/* ---------- 설정 ---------- */
const FW = window.FunEngWords || null;
const SIMILAR = window.LISTEN_SIMILAR || {};       // 5단계 함정 보기: 듣고 쓰기와 같은 '비슷한 철자' 목록
// 한 문제의 보기에 함께 넣지 않는 짝(listen/similar.js): 헷갈리는 짝(bird·fly 등, spec 17.4 부록 D)과 소리가 같은 짝(right·write 등)
const CONFUSABLE = Array.isArray(window.WORD_CONFUSABLE) ? window.WORD_CONFUSABLE : [];
const SOUNDALIKE = Array.isArray(window.LISTEN_SOUNDALIKE) ? window.LISTEN_SOUNDALIKE : [];
const QZ = window.SpeedQuiz;
const REC = window.FunEngRecords || null;
const IMG_DIR = '../memory/images/';
const LEVELS = QZ ? QZ.LEVELS : {};
const R = QZ ? QZ.RULES : {};
const RATE = 0.9;
const RIGHT_PAUSE = 0.26;   // 맞힌 뒤 다음 문제까지(초)
const WRONG_PAUSE = 0.6;    // 틀린 뒤 정답 보기를 초록 테두리로 보여 주는 시간(초)
const KEY = 'funeng.speed.v1';
const SVGNS = 'http://www.w3.org/2000/svg';
// 문제 카드 위 안내 (유형·보기 종류별)
const ASK = {
  1: { icon: 'i-book', text: '알맞은 뜻을 골라요' },
  2: { icon: 'i-image', text: '알맞은 그림을 골라요' },
  3: { icon: 'i-abc', text: '알맞은 영어 단어를 골라요' },
  4: { icon: 'i-speaker', text: '듣고 알맞은 그림을 골라요', en: '듣고 알맞은 영어 단어를 골라요' },
};

const $ = (s) => document.querySelector(s);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function icon(id, cls) {
  const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'i' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(SVGNS, 'use'); u.setAttribute('href', '#' + id); s.appendChild(u); return s;
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- 단어 (FunEngWords.ready() 뒤에 buildWords()로 만든다) ---------- */
const INFO = {};      // 영어 → { en, ko, sem, origin:'builtin'|'teacher'|'plan' }
const BY_SEM = {};    // 학기 → [{ en, ko }]
let SETS = [];        // [{ key:'3-1', grade, term, band:'3-4', count, color:'yellow' }] 학기 순서대로
function buildWords() {
  SETS = FW ? FW.sets() : [];
  SETS.forEach(({ key: sem }) => {
    BY_SEM[sem] = [];
    FW.list(sem).forEach(({ en, ko, origin }) => {
      const w = String(en).toLowerCase().trim();
      if (!/^[a-z]+$/.test(w)) return;
      INFO[w] = { en: w, ko: String(ko || ''), sem, origin: origin || 'builtin' };
      BY_SEM[sem].push({ en: w, ko: INFO[w].ko });
    });
  });
}
const setKeys = () => SETS.map((s) => s.key);
const setOf = (key) => SETS.find((s) => s.key === key) || null;
// 이 학기에 계획 단어가 들어 있는가 (GAME_WORDS "game"이거나 계획 파일을 못 불러왔으면 false → 예전 문제 순서)
const hasPlan = (sem) => (BY_SEM[sem] || []).some((w) => INFO[w.en].origin === 'plan');
// 두 단어의 뜻이 겹치는가 (FunEngWords.sameMeaning). quiz.js는 계산만 하고 이 함수를 ctx.sameKo로 받는다
const sameKo = (a, b) => !!(FW && typeof FW.sameMeaning === 'function' && INFO[a] && INFO[b] && FW.sameMeaning(INFO[a].ko, INFO[b].ko));
// 5단계 함정 단어(listen/similar.js)에서 이 학기 오답 후보 범위(FunEngWords.poolKeys, 그 학기 묶음 + 아래 묶음) 밖 학기의 단어를 뺀다(spec 17.4).
// 예: 3-1 bag의 함정 big은 6-2 단어라 3·4학년 학기 문제에는 나오지 않는다. 학기 단어가 아닌 함정(cap·cut 등)은 그대로.
// 학기는 게임 단어(기본·선생님)의 학기만 본다. 계획 단어(hair 6-1 계획 등)는 학기 단어가 아닌 함정처럼 그대로 둔다(듣고 쓰기와 같음)
function similarFor(sem) {
  const keys = new Set(FW ? FW.poolKeys(sem) : setKeys());
  const ok = (w) => {
    const k = String(w || '').toLowerCase().trim();
    return !Object.prototype.hasOwnProperty.call(INFO, k) || INFO[k].origin === 'plan' || keys.has(INFO[k].sem);
  };
  const out = {};
  (BY_SEM[sem] || []).forEach(({ en }) => { if (Array.isArray(SIMILAR[en])) out[en] = SIMILAR[en].filter(ok); });
  return out;
}
const bandName = (band) => String(band).replace('-', '·') + '학년'; // '3-4' → '3·4학년'
// 다시 그린 단추 무리에서 눌린(aria-pressed="true") 단추에 키보드 초점을 돌려준다(초점이 body로 가지 않게)
function focusPressed(sel) { const b = document.querySelector(sel + '[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); }

/* ---------- 포털에서 넘겨받는 값: ?nick=4-2-07&practice=1&sfx=0 (이름은 받지 않음) ---------- */
const QS = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } })();
const onOff = (v) => (v == null ? null : !/^(0|false|off|no)$/i.test(v));
const PRACTICE = onOff(QS.get('practice')) === true;
const NICK = String(QS.get('nick') || '').trim().slice(0, 20);
const STUDENT = (REC && REC.parseStudent(NICK)) ? REC.parseStudent(NICK).student : ''; // 학생 ID가 아니면 기록하지 않음
const PLAYER = STUDENT || 'guest';
const GRADE = STUDENT ? REC.parseStudent(STUDENT).grade : null; // 로그인 학년(학기 추천·학년 묶음)

/* ---------- 이 기기 저장 ---------- */
// players[학생].sem: 그 학생이 마지막으로 고른 학기. db.sem은 예전(기기에 하나뿐이던) 저장값이라 읽기만 한다
function load() {
  const base = { players: {}, sfx: true };
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === 'object') return Object.assign(base, d);
  } catch (e) { /* 처음 */ }
  return base;
}
const db = load();
if (!db.players || typeof db.players !== 'object') db.players = {};
if (onOff(QS.get('sfx')) !== null) db.sfx = onOff(QS.get('sfx'));
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장 못 함 */ } }
function prog(sem) {
  const p = db.players[PLAYER] = db.players[PLAYER] || {};
  const s = p[sem] = p[sem] || { cleared: 0, best: {} };
  s.cleared = clamp(Number(s.cleared) || 0, 0, 5);
  if (!s.best || typeof s.best !== 'object') s.best = {};
  return s;
}
const lastSem = () => (db.players[PLAYER] || {}).sem;
function rememberSem(sem) {
  const p = db.players[PLAYER] = db.players[PLAYER] || {};
  if (p.sem !== sem) { p.sem = sem; save(); }
}

/* ---------- 그림 (memory/images/영어단어.png). 그림이 있다고 알려진 단어(FunEngWords.hasImage, listen/images.js)이고 파일이 열리는 단어만 ---------- */
const imgState = {}; // 단어 → 'ok' | 'fail' | Promise
const imgSrc = (w) => (FW && FW.imageUrl(w)) || IMG_DIR + encodeURIComponent(w) + '.png';
function loadImg(w) {
  if (!FW || !FW.hasImage(w)) return Promise.resolve(false);
  const s = imgState[w];
  if (s === 'ok' || s === 'fail') return Promise.resolve(s === 'ok');
  if (s) return s;
  return (imgState[w] = new Promise((resolve) => {
    const i = new Image();
    const done = (ok) => { imgState[w] = ok ? 'ok' : 'fail'; resolve(ok); };
    i.onload = () => done(true);
    i.onerror = () => done(false); // 파일이 없으면(404) 조용히 그림 문제에서 뺀다
    i.src = imgSrc(w);
  }));
}
const hasImg = (w) => imgState[w] === 'ok';
function preloadSem(sem) {
  // 선생님 그림 묶음(FunEngWords.loadImages)을 먼저 받고 그 학기 그림을 미리 연다. 지금 단계에서 loadImages는 바로 끝남
  const all = Promise.resolve(FW && FW.loadImages(sem)).catch(() => {})
    .then(() => Promise.all((BY_SEM[sem] || []).map((w) => loadImg(w.en))));
  return Promise.race([all, new Promise((r) => setTimeout(r, 4000))]);
}

/* ---------- 영어 음성 (speechSynthesis, en-US) — 듣고 쓰기와 같은 규칙 ---------- */
const synth = ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') ? window.speechSynthesis : null;
// 장난감 목소리(macOS)는 고르지 않는다
const ODD_VOICE = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const GOOD_VOICE = /^(samantha|alex|ava|allison|susan|tom|nicky|evan|joelle|nathan|noelle|zoe|google us english|microsoft (aria|jenny|guy|ana|zira|david|mark))\b/i;
let voice = null;
let voiceState = synth ? 'wait' : 'none'; // 'ok' 영어 목소리 있음 | 'none' 없음 | 'wait' 아직 모름
function findVoice(list) {
  const en = list.filter((v) => /^en([-_]|$)/i.test(v.lang || '') && !ODD_VOICE.test(String(v.name || '')));
  const us = en.filter((v) => /^en[-_]us$/i.test(v.lang || ''));
  return us.find((v) => v.default) || us.find((v) => GOOD_VOICE.test(String(v.name || ''))) || us[0]
    || en.find((v) => GOOD_VOICE.test(String(v.name || ''))) || en[0] || null;
}
function refreshVoice() {
  if (!synth) return;
  let list = [];
  try { list = synth.getVoices() || []; } catch (e) { list = []; }
  if (list.length) {
    voice = findVoice(list);
    voiceState = voice ? 'ok' : 'none';
  }
  const notice = $('#voice-notice');
  if (notice) notice.hidden = voiceState !== 'none';
}
if (synth) {
  refreshVoice();
  if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', refreshVoice);
  else synth.onvoiceschanged = refreshVoice;
  setTimeout(() => { if (voiceState === 'wait') { voiceState = 'none'; refreshVoice(); } }, 1500); // 끝까지 비어 있으면 '음성 없음'
}
const voiceOk = () => voiceState === 'ok';
// interrupt: 지금 읽는 것을 멈추고 바로 읽기
function say(word, interrupt) {
  if (!synth || !word) return;
  try {
    if (interrupt) synth.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    if (voice) u.voice = voice;
    u.rate = RATE;
    synth.speak(u);
  } catch (e) { /* 소리 없이 진행 */ }
}
// iOS·크롬은 사용자가 누른 순간에 한 번 소리를 내야 그 뒤 자동으로 읽어 준다 → START에서 빈 발화
function wakeSpeech() {
  if (!synth) return;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(' ');
    u.lang = 'en-US'; u.volume = 0;
    synth.speak(u);
  } catch (e) { /* 무시 */ }
}
function hush() { if (synth) { try { synth.cancel(); } catch (e) { /* 무시 */ } } }

/* ---------- 효과음 ---------- */
let actx = null;
function audio() {
  if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { actx = new AC(); } catch (e) { return null; } }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, o) {
  o = o || {};
  const c = audio(); if (!c) return;
  const t = c.currentTime + (o.delay || 0);
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'sine'; osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol || 0.12, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(c.destination);
  osc.start(t); osc.stop(t + dur + 0.03);
}
const SFX = {
  ok: () => { tone(740, 0.1, { type: 'triangle' }); tone(1110, 0.16, { type: 'triangle', delay: 0.06 }); },
  wrong: () => tone(170, 0.28, { type: 'square', vol: 0.05 }),
  bonus: () => [880, 1175].forEach((f, i) => tone(f, 0.18, { type: 'sine', delay: i * 0.08, vol: 0.1 })),
  fever: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', delay: i * 0.06, vol: 0.12 })),
  clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'triangle', delay: i * 0.12, vol: 0.14 })),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.32, { type: 'sawtooth', delay: i * 0.18, vol: 0.05 })),
};
function sfx(name) { if (db.sfx && SFX[name]) { try { SFX[name](); } catch (e) { /* 무시 */ } } }

/* ---------- 화면 공통 ---------- */
function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id)); }
let toastTimer = 0;
function toast(text, ms) {
  const t = $('#toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms || 1500);
}
function setToggle(btn, on) { btn.setAttribute('aria-pressed', String(!!on)); const s = btn.querySelector('.st'); if (s) s.textContent = on ? '켜짐' : '꺼짐'; }
function starsNode(n) {
  const s = el('span', 'stars'); s.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 5; i += 1) s.appendChild(icon('i-star', 'i--star' + (i < n ? '' : ' off')));
  return s;
}

// 대화 창 (잠깐 멈춤·그만하기). acts: [{ text, primary, icon, fn }]
let dialogOpen = false;
function openDialog(title, text, acts) {
  $('#dlg-title').textContent = title;
  $('#dlg-text').textContent = text;
  const box = $('#dlg-acts'); box.textContent = '';
  acts.forEach((a) => {
    const b = el('button', 'btn' + (a.primary ? ' btn--primary' : '')); b.type = 'button';
    if (a.icon) b.appendChild(icon(a.icon));
    b.appendChild(el('span', null, a.text));
    b.addEventListener('click', () => { closeDialog(); a.fn(); });
    box.appendChild(b);
  });
  $('#overlay').hidden = false; dialogOpen = true;
  const first = box.querySelector('button'); if (first) first.focus();
}
function closeDialog() { $('#overlay').hidden = true; dialogOpen = false; }

/* ---------- 1. 시작 화면 ---------- */
// sem: 고른 학기, band: 보이는 학년 묶음('3-4' | '5-6'). ready() 뒤 initSel()에서 정한다
const sel = { sem: '', band: '', level: 1 };
const firstLevel = (sem) => (sem ? Math.min(5, prog(sem).cleared + 1) : 1);
// 처음 열리는 학기 (spec 17.3): 이 학생의 마지막 학기 → 학년·오늘 날짜로 추천.
// 예전 기기 저장값 db.sem(기기에 하나뿐, 예전 기본값 '3-1')은 학생 번호 없이 열었을 때만, 3·4학년 묶음이면 이어 쓴다
function firstSem() {
  const keys = setKeys();
  if (keys.includes(lastSem())) return lastSem();
  if (!GRADE && FW && keys.includes(db.sem) && setOf(db.sem).band === FW.bandOf(GRADE)) return db.sem;
  const sug = FW ? FW.suggestSet(GRADE, new Date()) : '';
  return keys.includes(sug) ? sug : (keys[0] || '');
}
function initSel() {
  sel.sem = firstSem();
  sel.band = (setOf(sel.sem) || {}).band || '';
  sel.level = firstLevel(sel.sem);
}
// 다른 학년 묶음을 누르면 그 묶음의 학기 하나를 고른다: 이 학생의 마지막 학기 → 추천 학기 → 묶음의 첫 학기
function pickBand(band) {
  if (band === sel.band) return;
  const keys = SETS.filter((s) => s.band === band).map((s) => s.key);
  const sug = FW ? FW.suggestSet(GRADE, new Date()) : '';
  sel.band = band;
  sel.sem = [lastSem(), sug].find((k) => keys.includes(k)) || keys[0] || '';
  sel.level = firstLevel(sel.sem);
  renderSems(); renderLevels();
  focusPressed('#band-tabs .bandtab');
}

function levelText(l) {
  const c = LEVELS[l];
  const extra = c.limit ? '문제당 ' + c.limit + '초' + (c.trap ? ' · 함정 보기' : '') : (c.types.includes(4) ? '듣고 고르기 추가' : (c.types.includes(3) ? '영어 고르기 추가' : '뜻·그림 고르기'));
  return { main: '보기 ' + c.n + '개 · 목표 ' + c.goal + '개', extra };
}
function renderStart() {
  $('#hello').textContent = (STUDENT ? REC.label(STUDENT) + ' 친구, ' : '')
    + (PRACTICE ? '연습 모드: 시간 제한 없이 ' + R.PRACTICE_N + '문제를 풀어요!' : '60초 동안 문제 카드를 보고 알맞은 답을 빨리 골라요!');
  $('#practice-tag').hidden = !PRACTICE;
  $('#voice-notice').hidden = voiceState !== 'none';
  setToggle($('#opt-sfx'), db.sfx);
  renderSems();
  renderLevels();
}
// 학년 묶음 단추 "3·4학년 | 5·6학년" (spec 17.3 B안). 묶음이 하나뿐이면 숨긴다
function renderBands() {
  const box = $('#band-tabs'), bands = FW ? FW.bands() : [];
  box.textContent = '';
  box.hidden = bands.length < 2;
  if (box.hidden) return;
  const mine = GRADE ? FW.bandOf(GRADE) : '';
  bands.forEach((band) => {
    const b = el('button', 'bandtab'); b.type = 'button';
    b.setAttribute('aria-pressed', String(band === sel.band));
    b.appendChild(el('span', null, bandName(band)));
    if (band === mine) b.appendChild(el('span', 'bandtab__me', '내 학년'));
    b.addEventListener('click', () => pickBand(band));
    box.appendChild(b);
  });
}
function renderSems() {
  if (!SETS.some((s) => s.band === sel.band)) sel.band = (setOf(sel.sem) || SETS[0] || {}).band || '';
  renderBands();
  const box = $('#sem-list'); box.textContent = '';
  SETS.filter((set) => set.band === sel.band).forEach((set) => {
    const s = set.key;
    const p = prog(s), on = s === sel.sem;
    const b = el('button', 'sem t-' + set.color); b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    const label = el('span', 'sem__label');
    label.append(el('span', 'sem__name', s), el('span', 'sem__ko', set.grade + '학년 ' + set.term + '학기'));
    const meta = el('span', 'sem__meta');
    meta.append(starsNode(p.cleared), el('span', null, p.cleared >= 5 ? '모두 완료!' : (p.cleared + 1) + '단계 도전'));
    const chk = el('span', 'sem__check'); chk.appendChild(icon('i-check'));
    b.append(label, meta, chk);
    b.setAttribute('aria-label', s + ' 학기, 5단계 중 ' + p.cleared + '단계 깸' + (on ? ', 고름' : ''));
    b.addEventListener('click', () => {
      sel.sem = s; rememberSem(s);
      sel.level = firstLevel(s);
      renderSems(); renderLevels();
      focusPressed('#sem-list .sem');
    });
    box.appendChild(b);
  });
}
function renderLevels() {
  const box = $('#level-list'); box.textContent = '';
  if (!sel.sem) return;
  const p = prog(sel.sem);
  if (sel.level > p.cleared + 1) sel.level = Math.min(5, p.cleared + 1);
  for (let l = 1; l <= 5; l += 1) {
    const open = l <= p.cleared + 1, on = open && l === sel.level;
    const t = levelText(l);
    const b = el('button', 'lv' + (open ? '' : ' is-locked')); b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    b.append(el('span', 'lv__n', l + '단계'), el('span', 'lv__d', t.main), el('span', 'lv__d lv__x', t.extra));
    const best = el('span', 'lv__best');
    if (p.best[l]) { best.appendChild(icon('i-star', 'i--star')); best.appendChild(el('span', null, String(p.best[l]))); }
    else if (!open) { best.appendChild(icon('i-lock')); best.appendChild(el('span', null, '잠김')); }
    b.appendChild(best);
    b.setAttribute('aria-label', l + '단계, ' + t.main + ', ' + t.extra + (open ? '' : ', 잠김') + (p.best[l] ? ', 최고 ' + p.best[l] + '점' : ''));
    b.addEventListener('click', () => {
      if (!open) { toast((p.cleared + 1) + '단계를 먼저 깨 봐요!'); return; }
      sel.level = l; renderLevels();
    });
    box.appendChild(b);
  }
}
$('#opt-sfx').addEventListener('click', () => { db.sfx = !db.sfx; save(); setToggle($('#opt-sfx'), db.sfx); sfx('ok'); });
$('#start-btn').addEventListener('click', () => startGame(sel.level));

// 다른 기기에서 깬 단계도 열리게: 기록 서버의 진행을 받아 합친다 (서버가 없거나 실패하면 이 기기 기록만)
async function syncPlayer() {
  if (!REC || !REC.enabled() || !STUDENT) return;
  try {
    const data = await REC.get('/api/player', { student: STUDENT, game: 'speed' });
    if (!data || !data.ok || !data.progress) return;
    let changed = false;
    setKeys().forEach((s) => {
      const r = data.progress[s]; if (!r) return;
      const p = prog(s);
      const c = clamp(Number(r.cleared) || 0, 0, 5);
      if (c > p.cleared) { p.cleared = c; changed = true; }
      Object.entries(r.best || {}).forEach(([l, v]) => { v = Number(v) || 0; if (v > (p.best[l] || 0)) { p.best[l] = v; changed = true; } });
    });
    if (changed) { save(); if ($('#s-start').classList.contains('active')) { sel.level = firstLevel(sel.sem); renderStart(); } }
  } catch (e) { /* 이 기기 기록만 */ }
}

/* ---------- 2. 게임 ---------- */
const arena = $('#arena');
const st = {
  run: 0, sem: '', level: 1, cfg: LEVELS[1], deal: null, q: null,
  remaining: 60, bonus: 0, penalty: 0, elapsed: 0, qTime: 0,
  score: 0, combo: 0, bestCombo: 0, right: 0, answered: 0, missed: [],
  feverLeft: 0, lock: false, lockLeft: 0, finishAfter: false,
  playing: false, paused: false, over: true, lastT: 0, raf: 0, isBest: false,
};

async function startGame(level) {
  if (!(BY_SEM[sel.sem] || []).length) { toast(FW ? '단어 목록을 아직 불러오지 못했어요' : '단어 파일(js/lib/words.js)을 찾을 수 없어요'); return; }
  // START를 누른 그 순간에 소리를 깨운다(자동 재생 제한)
  audio(); wakeSpeech();
  closeDialog();
  stopLoop();
  rememberSem(sel.sem); // 이 학생의 마지막 학기
  const run = ++st.run;
  const cfg = LEVELS[level];
  Object.assign(st, {
    sem: sel.sem, level, cfg, deal: null, q: null,
    remaining: R.GAME_SEC, bonus: 0, penalty: 0, elapsed: 0, qTime: 0,
    score: 0, combo: 0, bestCombo: 0, right: 0, answered: 0, missed: [],
    feverLeft: 0, lock: true, lockLeft: 0, finishAfter: false,
    playing: false, paused: false, over: false, isBest: false,
  });
  $('#hud-level').textContent = 'LV.' + level;
  $('#hud-sem').textContent = st.sem;
  $('#q-kind').textContent = '';
  $('#q-body').textContent = '';
  $('#answers').textContent = '';
  $('#qlimit').hidden = true;
  arena.classList.remove('fever');
  $('#fever').hidden = true;
  $('#clock').classList.toggle('is-practice', PRACTICE);
  show('s-game');
  revealFrame();
  updateHud();
  arenaMsg('준비!');
  await Promise.all([preloadSem(st.sem), fontsReady()]);
  if (run !== st.run || st.over) return;
  st.deal = QZ.createDealer({
    level, words: BY_SEM[st.sem], hasImg, voice: voiceOk, similar: similarFor(st.sem), confusable: CONFUSABLE, soundalike: SOUNDALIKE,
    sameKo, picShare: hasPlan(st.sem),
  });
  setTimeout(() => {
    if (run !== st.run || st.over) return;
    arenaMsg('');
    st.playing = true;
    st.lastT = performance.now();
    nextQuestion();
    st.raf = requestAnimationFrame(frame);
  }, 700);
}
// 포털 안(iframe)에서 열렸으면 게임 창을 화면 맨 위로 올려 보기 버튼까지 보이게 한다
function revealFrame() {
  try {
    const f = window.frameElement;
    if (!f || typeof f.getBoundingClientRect !== 'function') return;
    const r = f.getBoundingClientRect(), vh = window.parent.innerHeight;
    if (r.top < 0 || r.bottom > vh) f.scrollIntoView({ block: 'start', behavior: 'smooth' });
  } catch (e) { /* 다른 주소에서 넣은 경우 등: 그대로 */ }
}
function fontsReady() {
  if (!document.fonts || !document.fonts.ready) return Promise.resolve();
  return Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
}
function stopLoop() { st.playing = false; cancelAnimationFrame(st.raf); }

function frame(t) {
  if (!st.playing) return;
  const dt = Math.min(0.1, Math.max(0, (t - st.lastT) / 1000));
  st.lastT = t;
  if (!st.paused && !st.over) step(dt);
  st.raf = requestAnimationFrame(frame);
}
// 게임 시계 한 걸음 (멈춤 중에는 흐르지 않음)
function step(dt) {
  st.elapsed += dt;
  if (st.feverLeft > 0) {
    st.feverLeft = Math.max(0, st.feverLeft - dt);
    if (!st.feverLeft) feverOff();
  }
  if (!PRACTICE) {
    st.remaining -= dt;
    if (st.remaining <= 0) { st.remaining = 0; renderClock(); endGame(); return; }
  }
  if (st.lock) {
    st.lockLeft -= dt;
    if (st.lockLeft <= 0) {
      if (st.finishAfter) endGame();
      else nextQuestion();
    }
  } else if (st.cfg.limit && !PRACTICE && st.q) {
    st.qTime += dt;
    if (st.qTime >= st.cfg.limit) timeUp();
  }
  renderClock();
}

function nextQuestion() {
  if (st.over) return;
  st.q = st.deal();
  st.qTime = 0;
  st.lock = false;
  renderQuestion(st.q);
  if (st.q.prompt === 'sound' && !st.paused) say(st.q.en, true); // 멈춤 중이면 '계속하기'에서 읽는다(resume)
}

// ---- 문제 카드 + 보기 ----
function renderQuestion(q) {
  const card = $('#qcard');
  card.className = 'qcard t' + q.type + ' p-' + q.prompt;
  const ask = ASK[q.type];
  const kind = $('#q-kind'); kind.textContent = '';
  kind.append(icon(ask.icon), el('span', null, q.type === 4 && q.kind === 'en' ? ask.en : ask.text));
  const body = $('#q-body'); body.textContent = '';
  if (q.prompt === 'en') { const t = el('span', 'q-en', q.en); t.lang = 'en'; body.appendChild(t); }
  else if (q.prompt === 'ko') body.appendChild(el('span', 'q-ko', q.ko));
  else if (q.prompt === 'pic') {
    const img = el('img', 'q-pic'); img.src = imgSrc(q.en); img.alt = q.ko + ' 그림'; img.draggable = false; body.appendChild(img);
  } else {
    const b = el('button', 'q-play'); b.type = 'button';
    b.append(icon('i-speaker'), el('span', null, '다시 듣기'));
    b.setAttribute('aria-label', '단어 다시 듣기 (스페이스 키)');
    body.appendChild(b); // 누르면 카드 클릭으로 올라가 다시 읽는다
  }
  const lim = $('#qlimit');
  lim.hidden = !(st.cfg.limit && !PRACTICE);
  lim.classList.remove('is-stop');
  const box = $('#answers'); box.textContent = '';
  box.className = 'answers n' + q.options.length + ' k-' + q.kind;
  q.options.forEach((en, i) => {
    const b = el('button', 'ans c' + (i + 1)); b.type = 'button';
    const no = el('span', 'ans__no num', String(i + 1)); no.setAttribute('aria-hidden', 'true');
    const inner = el('span', 'ans__body');
    let label;
    if (q.kind === 'ko') { label = (INFO[en] || {}).ko || ''; inner.appendChild(el('span', 'ans__ko', label)); }
    else if (q.kind === 'en') { const t = el('span', 'ans__en', en); t.lang = 'en'; inner.appendChild(t); label = en; }
    else { const img = el('img'); img.src = imgSrc(en); img.alt = ''; img.draggable = false; inner.appendChild(img); label = ((INFO[en] || {}).ko || '') + ' 그림'; }
    const mark = el('span', 'ans__mark'); mark.setAttribute('aria-hidden', 'true'); mark.appendChild(icon('i-check'));
    b.append(no, inner, mark);
    b.setAttribute('aria-label', (i + 1) + '번 ' + label);
    b.addEventListener('click', () => choose(i));
    box.appendChild(b);
  });
  fitQuestion();
  renderClock(); // 문제당 제한 시간 표시를 이 문제(이 단계) 값으로
}
$('#qcard').addEventListener('click', () => { if (st.q && st.q.prompt === 'sound' && canAnswer()) say(st.q.en, true); });

// 글자가 칸에 들어가게 (문제 카드: 영어 Fredoka 40px 이상·한글 Jua 32px 이상, 보기: 영어 16~34px·한글 16~30px)
const measure = document.createElement('canvas').getContext('2d');
function textW(text, font) { measure.font = font; return measure.measureText(text).width || 1; }
function fitQuestion() {
  const body = $('#q-body');
  const aw = Math.max(40, body.clientWidth - 24), ah = Math.max(30, body.clientHeight - 8);
  const en = body.querySelector('.q-en');
  if (en) en.style.fontSize = Math.round(clamp(Math.min(aw / textW(en.textContent, '600 100px Fredoka, Jua, sans-serif') * 100, ah * 0.8, 84), 40, 84)) + 'px';
  const ko = body.querySelector('.q-ko');
  if (ko) {
    const one = Math.min(aw / textW(ko.textContent, '400 100px Jua, Fredoka, sans-serif') * 100, ah * 0.75, 68);
    if (one >= 32) { wrapKo(ko, false); ko.style.fontSize = Math.round(one) + 'px'; }
    else wrapKo(ko, true, aw, ah, 32, 20);
  }
  document.querySelectorAll('#answers .ans').forEach((b) => {
    const inner = b.querySelector('.ans__body');
    const w = Math.max(30, inner.clientWidth - 4), h = Math.max(20, inner.clientHeight - 4);
    const e = inner.querySelector('.ans__en');
    if (e) e.style.fontSize = Math.round(clamp(Math.min(w / textW(e.textContent, '600 100px Fredoka, Jua, sans-serif') * 100, h * 0.7, 34), 16, 34)) + 'px';
    const k = inner.querySelector('.ans__ko');
    if (k) {
      const one = Math.min(w / textW(k.textContent, '400 100px Jua, Fredoka, sans-serif') * 100, h * 0.62, 30);
      if (one >= 16) { wrapKo(k, false); k.style.fontSize = Math.round(one) + 'px'; }
      else wrapKo(k, true, w, h, 16, 10);
    }
  });
}
// 긴 뜻(계획 단어 8~10자, 원본 관리자가 고친 뜻 20자까지, Review 2026-12-04): 최소 글자 크기로도 한 줄에 안 들어가면
// 줄을 바꾸고(낱말 사이에서, 긴 낱말은 아무 데서나) 칸에 들어갈 때까지 글자를 줄인다. 게임 단어 뜻(5자까지)은 예전처럼 한 줄
function wrapKo(node, on, w, h, max, min) {
  node.style.whiteSpace = on ? 'normal' : '';
  node.style.wordBreak = on ? 'keep-all' : '';
  node.style.overflowWrap = on ? 'anywhere' : '';
  node.style.lineHeight = on ? '1.05' : '';
  node.style.maxWidth = on ? w + 'px' : '';
  if (!on) return;
  let fs = max;
  node.style.fontSize = fs + 'px';
  while (fs > min) {
    if (node.offsetWidth <= w + 1 && node.offsetHeight <= h + 1) break;   // offset 크기는 눌림·튀어나옴 변형(transform)의 영향을 받지 않는다
    fs -= 1;
    node.style.fontSize = fs + 'px';
  }
}
window.addEventListener('resize', () => { if ($('#s-game').classList.contains('active')) fitQuestion(); });
window.addEventListener('orientationchange', () => setTimeout(() => { if ($('#s-game').classList.contains('active')) fitQuestion(); }, 200));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if ($('#s-game').classList.contains('active')) fitQuestion(); });

// ---- 고르기 ----
const canAnswer = () => st.playing && !st.over && !st.paused && !st.lock && !dialogOpen && !!st.q;
function choose(i) {
  if (!canAnswer()) return;
  const q = st.q;
  if (i < 0 || i >= q.options.length) return;
  st.answered += 1;
  if (i === q.answer) right(i);
  else wrong(i, false);
}
function ansEl(i) { return document.querySelectorAll('#answers .ans')[i] || null; }
function settle(i, cls) {
  const b = ansEl(i); if (!b) return;
  b.classList.add(cls);
  const u = b.querySelector('.ans__mark use'); if (u) u.setAttribute('href', cls === 'is-bad' ? '#i-x' : '#i-check');
}
function lockFor(sec) {
  st.lock = true;
  st.lockLeft = sec;
  $('#answers').classList.add('is-done');
  if (!PRACTICE && st.cfg.limit) $('#qlimit').classList.add('is-stop');
}
function right(i) {
  const fever = st.feverLeft > 0;
  st.combo += 1;
  st.bestCombo = Math.max(st.bestCombo, st.combo);
  st.right += 1;
  const gain = QZ.points(st.combo, fever);
  st.score += gain;
  settle(i, 'is-ok');
  const x = QZ.multiplier(st.combo) * (fever ? R.FEVER_X : 1);
  floatAt('+' + gain + (x > 1 ? ' ×' + x : ''), ansEl(i), 'gain');
  sfx('ok');
  live('정답! ' + gain + '점');
  const bonus = PRACTICE ? 0 : QZ.bonusAt(st.combo);
  if (bonus) {
    st.remaining += bonus; st.bonus += bonus;
    floatClock('+' + bonus + '초', 'plus');
    setTimeout(() => sfx('bonus'), 120);
  }
  if (QZ.feverAt(st.combo)) feverOn();
  bumpCombo();
  updateHud();
  finishOrNext(RIGHT_PAUSE);
}
// 틀림·시간 초과: 콤보 0, -2초, 정답 보기를 0.6초 보여 준 뒤 다음
function wrong(i, timedOut) {
  const q = st.q;
  st.combo = 0;
  st.missed.push(q.en);
  if (i >= 0) {
    settle(i, 'is-bad');
    const b = ansEl(i);
    if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  }
  settle(q.answer, 'is-answer');
  sfx('wrong');
  live((timedOut ? '시간 초과! ' : '틀렸어요. ') + '정답은 ' + answerText(q) + '.');
  if (timedOut) arenaMsg('시간 초과!', 600, true);
  if (!PRACTICE) {
    const cut = Math.min(R.WRONG_SEC, st.remaining); // 남은 시간보다 많이 줄이지 않는다(걸린 시간 계산이 맞도록)
    st.remaining -= cut; st.penalty += cut;
    floatClock('-' + R.WRONG_SEC + '초', 'minus');
  }
  bumpCombo();
  updateHud();
  finishOrNext(WRONG_PAUSE);
}
function timeUp() {
  if (!canAnswer()) return;
  st.answered += 1;
  wrong(-1, true);
}
function finishOrNext(sec) {
  lockFor(sec);
  if (PRACTICE && st.answered >= R.PRACTICE_N) st.finishAfter = true;
  if (!PRACTICE && st.remaining <= 0) endGame();
}
function answerText(q) {
  if (q.kind === 'ko') return (INFO[q.en] || {}).ko || q.en;
  if (q.kind === 'pic') return ((INFO[q.en] || {}).ko || q.en) + ' 그림';
  return q.en;
}

// ---- 피버 타임: 10콤보마다 5초 동안 점수 2배 ----
function feverOn() {
  const was = st.feverLeft > 0;
  st.feverLeft = R.FEVER_SEC;
  arena.classList.add('fever');
  $('#fever').hidden = false;
  if (!was) { arenaMsg('피버 타임! 점수 2배', 1100, true); sfx('fever'); live('피버 타임! 5초 동안 점수 2배'); }
}
function feverOff() {
  st.feverLeft = 0;
  arena.classList.remove('fever');
  $('#fever').hidden = true;
}

// ---- 위쪽 표시 ----
function renderClock() {
  const clock = $('#clock');
  const fill = $('#tbar-fill');
  if (PRACTICE) {
    fill.style.width = (st.answered / R.PRACTICE_N * 100).toFixed(1) + '%';
    $('#time-n').textContent = st.answered + '/' + R.PRACTICE_N;
    $('#time-u').textContent = '문제';
    clock.classList.remove('mid', 'low');
  } else {
    const left = Math.max(0, st.remaining);
    fill.style.width = (Math.min(1, left / R.GAME_SEC) * 100).toFixed(1) + '%';
    $('#time-n').textContent = String(Math.ceil(left - 1e-6));
    $('#time-u').textContent = '초';
    clock.classList.toggle('mid', left <= 30 && left > 12);
    clock.classList.toggle('low', left <= 12);
    const sr = $('#time-sr'); const say10 = Math.ceil(left / 10) * 10;
    if (sr.dataset.v !== String(say10)) { sr.dataset.v = String(say10); sr.textContent = '남은 시간 약 ' + say10 + '초'; }
  }
  if (st.cfg.limit && !PRACTICE && st.q) {
    const left = Math.max(0, st.cfg.limit - st.qTime);
    $('#qlimit-fill').style.width = (left / st.cfg.limit * 100).toFixed(1) + '%';
    $('#qlimit-n').textContent = String(Math.ceil(left - 1e-6));
    $('#qlimit').classList.toggle('low', left <= Math.min(1.5, st.cfg.limit / 2));
  }
  if (st.feverLeft > 0) $('#fever-t').textContent = String(Math.ceil(st.feverLeft - 1e-6));
}
function updateHud() {
  $('#score').textContent = String(st.score);
  $('#combo-n').textContent = String(st.combo);
  const m = QZ.multiplier(st.combo);
  $('#combo-x').textContent = '×' + m;
  const c = $('#combo');
  c.classList.toggle('x2', m === 2);
  c.classList.toggle('x3', m === 3);
  c.setAttribute('aria-label', '콤보 ' + st.combo + ', 점수 ' + m + '배');
  renderClock();
}
function bumpCombo() {
  const c = $('#combo'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
}
function floatAt(text, anchor, cls) {
  if (!anchor) return;
  const a = anchor.getBoundingClientRect(), r = arena.getBoundingClientRect();
  const f = el('div', 'float' + (cls ? ' ' + cls : ''), text);
  f.style.left = (a.left - r.left + a.width / 2) + 'px';
  f.style.top = Math.max(2, a.top - r.top - 8) + 'px';
  arena.appendChild(f);
  setTimeout(() => f.remove(), 900);
}
function floatClock(text, cls) {
  const clock = $('#clock');
  const f = el('span', 'tfloat ' + cls, text);
  clock.appendChild(f);
  clock.classList.remove('flash-plus', 'flash-minus'); void clock.offsetWidth; clock.classList.add('flash-' + cls);
  setTimeout(() => f.remove(), 900);
}
// 판 가운데 큰 알림(준비·시간 끝). top이면 문제를 가리지 않게 판 맨 위에 작게(피버·시간 초과)
let msgTimer = 0;
function arenaMsg(text, ms, top) {
  const m = $('#arena-msg');
  m.textContent = text;
  m.classList.toggle('top', !!top);
  m.classList.toggle('show', !!text);
  clearTimeout(msgTimer);
  if (text && ms) msgTimer = setTimeout(() => m.classList.remove('show'), ms);
}
let liveTimer = 0;
function live(text) {
  const l = $('#live'); l.textContent = '';
  clearTimeout(liveTimer); liveTimer = setTimeout(() => { l.textContent = text; }, 30);
}

/* ---------- 키보드: 1~4 고르기, 스페이스 다시 듣기, Esc 그만 ---------- */
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen) return;
  if (!$('#s-game').classList.contains('active')) return;
  if (e.key === 'Escape') { e.preventDefault(); askQuit(); return; }
  const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code || '') || /^([1-4])$/.exec(e.key || '');
  if (m) {
    e.preventDefault();
    const i = Number(m[1]) - 1;
    const b = ansEl(i);
    if (b && canAnswer()) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 110); }
    choose(i);
    return;
  }
  if ((e.key === ' ' || e.code === 'Space') && st.q && st.q.prompt === 'sound') {
    e.preventDefault();
    if (canAnswer()) say(st.q.en, true);
  }
});

/* ---------- 멈춤·그만 ---------- */
// '준비!' 중(아직 playing 전)에 그만 창을 열어도 멈춘다. 안 그러면 창 뒤에서 게임이 시작돼 시간이 흐른다 (Review 2026-12-02)
function pause() { if (!st.over) { st.paused = true; hush(); } }
function resume() {
  st.paused = false; st.lastT = performance.now();
  if (st.q && st.q.prompt === 'sound' && !st.lock) say(st.q.en, true);
}
function askQuit() {
  if (st.over) { backToStart(); return; }
  pause();
  openDialog('그만할까요?', '이번 판은 기록되지 않아요.', [
    { text: '그만하기', primary: true, icon: 'i-door', fn: backToStart },
    { text: '계속하기', icon: 'i-arrow', fn: resume },
  ]);
}
$('#quit').addEventListener('click', askQuit);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !st.playing || st.over || st.paused) return;
  pause();
  openDialog('잠깐 멈췄어요', '준비되면 계속해요.', [{ text: '계속하기', primary: true, icon: 'i-arrow', fn: resume }]);
});
function backToStart() {
  st.over = true; st.run += 1;
  stopLoop(); hush(); feverOff(); closeDialog(); arenaMsg('');
  renderStart(); show('s-start');
}

/* ---------- 끝 ---------- */
// 걸린 시간(초) = 60 + 보너스(+3초 합) − 감점(−2초 합) − 남은 시간 = 실제로 한 시간. 연습 모드는 실제로 한 시간
function playedSeconds() {
  if (PRACTICE) return Math.round(st.elapsed);
  return Math.round(R.GAME_SEC + st.bonus - st.penalty - Math.max(0, st.remaining));
}
function endGame() {
  if (st.over) return;
  st.over = true;
  st.lock = true;
  hush();
  feverOff();
  const passed = st.right >= st.cfg.goal;         // 성공 기준(목표 개수) 이상
  const cleared = passed && !PRACTICE;             // 연습 모드는 단계를 열지 않고 기록하지 않는다
  sfx(passed ? 'clear' : 'fail');
  arenaMsg(PRACTICE ? '연습 끝!' : '시간 끝!');
  // 이 기기 진행: 성공하면 다음 단계 열림. 최고 점수는 성공한 판만(연습 모드 제외)
  const p = prog(st.sem);
  const prevBest = p.best[st.level] || 0;
  st.isBest = cleared && st.score > prevBest;
  if (cleared) p.cleared = Math.max(p.cleared, st.level);
  if (st.isBest) p.best[st.level] = st.score;
  save();
  sendRecord(cleared);
  const run = st.run;
  setTimeout(() => {
    if (run !== st.run) return;
    stopLoop(); arenaMsg('');
    renderEnd(passed, cleared);
    show('s-end');
    $('#end-title').focus({ preventScroll: true });
  }, 1200);
}
// 한 판 끝날 때 한 줄. 학생 ID가 없거나(단독 실행) 연습 모드면 보내지 않는다
function sendRecord(cleared) {
  if (!REC || PRACTICE || !STUDENT) return;
  REC.send({
    student: STUDENT, game: 'speed', sem: st.sem, level: st.level, mission: '', words: '',
    score: st.score, cleared, seconds: playedSeconds(), moves: st.answered, missed: QZ.missedText(st.missed),
  });
}
function wordItem(en) {
  const w = INFO[en] || { en, ko: '' };
  const b = el('button', 'witem'); b.type = 'button';
  if (hasImg(en)) { const img = el('img'); img.src = imgSrc(en); img.alt = ''; img.draggable = false; b.appendChild(img); }
  const t = el('span', 'witem__t');
  const e = el('span', 'witem__en' + (en.length >= 8 ? ' long' : ''), en); e.lang = 'en';
  t.append(e, el('span', 'witem__ko', w.ko));
  b.append(t, icon('i-speaker'));
  b.setAttribute('aria-label', en + ' ' + w.ko + ' 발음 듣기');
  b.addEventListener('click', () => say(en, true));
  return b;
}
function renderEnd(passed, cleared) {
  const missed = [...new Set(st.missed)];
  $('#end-art').setAttribute('href', passed ? '#art-win' : '#art-lose');
  let title;
  if (PRACTICE) title = '연습 끝! ' + R.PRACTICE_N + '문제 중 ' + st.right + '개 맞혔어요';
  else if (cleared) title = st.level === 5 ? st.sem + ' 학기 5단계까지 성공!' : st.level + '단계 성공!';
  else title = '아쉬워요! ' + (st.cfg.goal - st.right) + '개만 더 맞히면 돼요';
  $('#end-title').textContent = title;
  $('#end-sub').textContent = st.sem + ' 학기 · ' + st.level + '단계' + (PRACTICE ? ' · 연습 모드(기록하지 않음)' : '');
  $('#end-score').textContent = String(st.score);
  $('#end-best').hidden = !st.isBest;
  $('#st-right').textContent = String(st.right);
  $('#st-answered').textContent = String(st.answered);
  $('#st-goal').textContent = String(st.cfg.goal);
  $('#st-combo').textContent = String(st.bestCombo);
  $('#st-time').textContent = String(playedSeconds());
  $('#end-calc').textContent = PRACTICE
    ? '연습 모드는 시간 제한이 없고, 점수는 최고 기록에 넣지 않아요.'
    : '60초 + 보너스 ' + st.bonus + '초 − 틀려서 줄어든 ' + Math.round(st.penalty) + '초 · 목표 ' + st.cfg.goal + '개 중 ' + Math.min(st.right, st.cfg.goal) + '개';
  $('#miss-count').textContent = String(missed.length);
  const box = $('#miss-list'); box.textContent = '';
  if (!missed.length) box.appendChild(el('p', 'wlist__empty', st.answered ? '틀린 단어가 없어요. 대단해요!' : '푼 문제가 없어요.'));
  else missed.forEach((en) => box.appendChild(wordItem(en)));
  $('#miss-how').hidden = !missed.length;
  const open = prog(st.sem).cleared >= st.level;   // 다음 단계가 열려 있는가
  const hasNext = st.level < 5 && (cleared || (PRACTICE && open));
  $('#next-btn').hidden = !hasNext;
  $('#again-btn').classList.toggle('btn--primary', !hasNext);
  sel.sem = st.sem;
  sel.level = hasNext ? st.level + 1 : st.level;
}
$('#next-btn').addEventListener('click', () => startGame(Math.min(5, st.level + 1)));
$('#again-btn').addEventListener('click', () => startGame(st.level));
$('#menu-btn').addEventListener('click', () => { renderStart(); show('s-start'); });

/* ---------- 시작 ---------- */
document.addEventListener('pointerdown', () => audio(), { once: true });
// 단어 한 겹이 준비된 뒤(계획 단어까지 합친 뒤, 최대 약 3초) 단어 목록·학기 단추를 만든다
Promise.resolve(FW && FW.ready({ plan: true })).catch(() => {}).then(() => {
  buildWords();
  initSel();
  renderStart();
  syncPlayer();
  if (!FW) toast('단어 파일(js/lib/words.js)을 찾을 수 없어요', 5000);
  else if (!Object.keys(INFO).length) toast('단어 목록(memory/words.js)을 불러오지 못했어요', 5000);
  else if (!QZ) toast('게임 파일(speed/quiz.js)을 불러오지 못했어요', 5000);
});
})();
