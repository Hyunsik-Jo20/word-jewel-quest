// 듣고 쓰기 (Listen & Type) — spec 15장, instructions/07-build-listen-type.md
// 하늘에서 비슷한 단어 3~4장이 한 줄(뭉치)로 내려오고, 정답 영어 단어를 음성으로 읽어 준다.
// 들은 영어 단어를 쓰면 그 뭉치가 한꺼번에 터진다. 바닥에 닿으면 하트 -1.
// 불러오는 순서: ../config.js → ../js/lib/records.js → ../memory/words.js → similar.js → images.js → ../data/word-plan-2022.js → ../js/lib/words.js → pick.js → 이 파일
// 단어·학기 목록·그림 있음 표시는 공통 단어 한 겹(window.FunEngWords)에서만 읽는다(spec 17.2). words.js·images.js를 직접 읽지 않는다.
// 학기 단어 = 게임 단어 20개 + 계획 단어(FunEngWords.ready({ plan:true }), spec 18장). 계획 단어가 든 학기는 ⌈n/3⌉을 그림 뭉치로,
// 나머지는 학기 전체에서 음성 + 한글 뭉치(뜻) 또는 영어 뭉치로 낸다. config.js GAME_WORDS "game"이면 예전과 같다.
(function () {
'use strict';

/* ---------- 설정 ---------- */
const FW = window.FunEngWords || null;
const SIMILAR = window.LISTEN_SIMILAR || {};
const PICK = window.ListenPick;
const REC = window.FunEngRecords || null;
const IMG_DIR = '../memory/images/';
// cards: 뭉치 장수, fall: 위→바닥 시간(초), max: 동시에 떠 있는 뭉치 수, gap: 앞 뭉치가 이만큼(0~1) 내려온 뒤 다음 뭉치, n: 한 판 문제 수
const LEVELS = {
  1: { cards: 3, fall: 14, max: 1, gap: 1, n: 8 },
  2: { cards: 3, fall: 12, max: 1, gap: 1, n: 10 },
  3: { cards: 3, fall: 10, max: 2, gap: 0.6, n: 12 },  // 1~2줄: 앞 줄이 60% 내려와야 다음 줄
  4: { cards: 4, fall: 9, max: 2, gap: 0.45, n: 14 },
  5: { cards: 4, fall: 8, max: 2, gap: 0.4, n: 16 },
};
const HEARTS = 3;
const HINTS = 3;              // 첫 글자 힌트: 한 판 3번
const HINT_COST = 40;         // 힌트를 쓴 뭉치 점수 -40
const BASE = 100;             // 맞힘
const HEIGHT_BONUS = 50;      // 남은 높이 비율 × 50
const COMBO_STEP = 10;        // 연속 맞힘 +10씩
const COMBO_MAX = 50;         // 최대 +50
const PRACTICE_SLOW = 1.5;    // 연습 모드: 1.5배 천천히 내려옴
const RATE = 0.9, RATE_SLOW = 0.7;
const MAX_INPUT = 15;
const FLOOR = 14;             // 바닥 띠 높이(px)
const TOP = 14;               // 하늘 위쪽 여백(px): 스피커 표시가 잘리지 않게
const ROW_GAP = 22;           // 두 줄이 함께 내려올 때 줄 사이 최소 간격(px)
const KEY = 'funeng.listen.v1';
const KIND = { en: { label: 'ABC', name: '영어' }, pic: { label: '그림', name: '그림' }, ko: { label: '가', name: '한글' } };
const SVGNS = 'http://www.w3.org/2000/svg';

const $ = (s) => document.querySelector(s);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function icon(id, cls) {
  const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'i' + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(SVGNS, 'use'); u.setAttribute('href', '#' + id); s.appendChild(u); return s;
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* ---------- 단어 (FunEngWords.ready() 뒤에 buildWords()로 만든다) ---------- */
const INFO = {};       // 영어 → { en, ko, sem, origin:'builtin'|'teacher'|'plan' }
const EN_BY_SEM = {};  // 학기 → ['book', ...]
let SETS = [];         // [{ key:'3-1', grade, term, band:'3-4', count, color:'yellow' }] 학기 순서대로
function buildWords() {
  SETS = FW ? FW.sets() : [];
  SETS.forEach(({ key: sem }) => {
    EN_BY_SEM[sem] = [];
    FW.list(sem).forEach(({ en, ko, origin }) => {
      const w = String(en).toLowerCase().trim();
      if (!/^[a-z]+$/.test(w)) return;
      INFO[w] = { en: w, ko: String(ko || ''), sem, origin: origin || 'builtin' };
      EN_BY_SEM[sem].push(w);
    });
  });
}
const wordsOf = (sem) => (EN_BY_SEM[sem] || []).map((en) => INFO[en]);
// 이 학기에 계획 단어가 들어 있는가 (GAME_WORDS "game"이거나 계획 파일을 못 불러왔으면 false → 예전 문제 고르기)
const hasPlan = (sem) => (EN_BY_SEM[sem] || []).some((en) => INFO[en].origin === 'plan');
// 두 단어의 뜻이 겹치는가 (FunEngWords.sameMeaning: 쉼표로 나눈 조각 중 하나라도 같음). 한글 뭉치에 함께 넣지 않는다
const sameKo = (a, b) => !!(FW && typeof FW.sameMeaning === 'function' && INFO[a] && INFO[b] && FW.sameMeaning(INFO[a].ko, INFO[b].ko));
const setKeys = () => SETS.map((s) => s.key);
const setOf = (key) => SETS.find((s) => s.key === key) || null;
const bandName = (band) => String(band).replace('-', '·') + '학년'; // '3-4' → '3·4학년'
// 다시 그린 단추 무리에서 눌린(aria-pressed="true") 단추에 키보드 초점을 돌려준다(초점이 body로 가지 않게)
function focusPressed(sel) { const b = document.querySelector(sel + '[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); }
// 영어 뭉치 오답 후보 학기: 그 학기의 묶음 + 아래 묶음(spec 17.4, FunEngWords.poolKeys). 3·4학년 학기는 3·4학년 4학기 전부(전과 같음)
function poolOf(sem) {
  const out = {};
  (FW ? FW.poolKeys(sem) : setKeys()).forEach((k) => { if (EN_BY_SEM[k]) out[k] = EN_BY_SEM[k]; });
  return out;
}
// 비슷한 철자 단어(similar.js)도 같은 범위로 거른다: 3·4학년 학기 문제에 5·6학년 단어(bag → big 등)가 나오지 않게.
// 학기는 게임 단어(기본·선생님)의 학기만 본다. 계획 단어는 ''(학기 단어가 아닌 단어처럼 그대로 둠): 계획 학기로 거르면
// 3·4학년 목록에서 chair → hair(6-1 계획), window → wind(6-1 계획) 같은 함정 30개가 빠지기 때문(spec-plan-words-games 3.2)
const semOfWord = (w) => (Object.prototype.hasOwnProperty.call(INFO, w) && INFO[w].origin !== 'plan' ? INFO[w].sem : '');
const curatedOf = (en, pool) => PICK.keepInPool(SIMILAR[en], pool, semOfWord);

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
  const base = { players: {}, slow: false, sfx: true };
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

/* ---------- 그림 (memory/images/영어단어.png). 그림이 있다고 알려진 단어(FunEngWords.hasImage)만. 파일이 없으면 그 단어의 그림 뭉치를 만들지 않음 ---------- */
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
    i.onerror = () => done(false); // 404는 조용히 건너뜀
    i.src = imgSrc(w);
  }));
}
const hasImg = (w) => imgState[w] === 'ok';
function preloadSem(sem) {
  // 선생님 그림 묶음(FunEngWords.loadImages)을 먼저 받고 그 학기 그림을 미리 연다. 지금 단계에서 loadImages는 바로 끝남
  const all = Promise.resolve(FW && FW.loadImages(sem)).catch(() => {})
    .then(() => Promise.all((EN_BY_SEM[sem] || []).map(loadImg)));
  return Promise.race([all, new Promise((r) => setTimeout(r, 4000))]);
}
// 그림 뭉치를 만들 수 있는가: 정답 그림 + 같은 학기 다른 단어 그림이 (장수-1)개 이상
function canPic(en, sem, cards) {
  return hasImg(en) && (EN_BY_SEM[sem] || []).filter((w) => w !== en && hasImg(w)).length >= cards - 1;
}

/* ---------- 영어 음성 (speechSynthesis, en-US) ---------- */
const synth = ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') ? window.speechSynthesis : null;
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const TRUSTED = /^(samantha|alex|ava|allison|susan|tom|nicky|evan|joelle|nathan|noelle|zoe|google us english|microsoft (aria|jenny|guy|ana|zira|david|mark))\b/i;
let voice = null;
let voiceState = synth ? 'wait' : 'none'; // 'ok' 영어 목소리 있음 | 'none' 없음 | 'wait' 아직 모름
function chooseVoice(list) {
  const en = list.filter((v) => /^en([-_]|$)/i.test(v.lang || '') && !NOVELTY.test(String(v.name || '')));
  const us = en.filter((v) => /^en[-_]us$/i.test(v.lang || ''));
  return us.find((v) => v.default) || us.find((v) => TRUSTED.test(String(v.name || ''))) || us[0]
    || en.find((v) => TRUSTED.test(String(v.name || ''))) || en[0] || null;
}
function pickVoice() {
  if (!synth) return;
  let list = [];
  try { list = synth.getVoices() || []; } catch (e) { list = []; }
  if (list.length) {
    voice = chooseVoice(list);
    voiceState = voice ? 'ok' : 'none';
  }
  const notice = $('#voice-notice');
  if (notice) notice.hidden = voiceState !== 'none';
}
if (synth) {
  pickVoice();
  if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', pickVoice);
  else synth.onvoiceschanged = pickVoice;
  // 목소리 목록이 끝까지 비어 있으면 '영어 음성 없음'으로 본다
  setTimeout(() => { if (voiceState === 'wait') { voiceState = 'none'; pickVoice(); } }, 1500);
}
const noVoice = () => voiceState !== 'ok';
// interrupt: 지금 읽는 것을 멈추고 바로 읽기(누를 때). 아니면 순서대로 이어 읽기(자동)
function say(word, interrupt) {
  if (!synth || !word) return;
  try {
    if (interrupt) synth.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    if (voice) u.voice = voice;
    u.rate = db.slow ? RATE_SLOW : RATE;
    synth.speak(u);
  } catch (e) { /* 소리 없이 진행 */ }
}
// iOS·크롬은 사용자가 누를 때 한 번 소리를 내야 그 뒤 자동으로 읽어 줄 수 있다 → 시작 버튼에서 빈 발화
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
  if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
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
  pop: () => { tone(660, 0.12, { type: 'triangle' }); tone(990, 0.2, { type: 'triangle', delay: 0.08 }); },
  wrong: () => tone(180, 0.26, { type: 'square', vol: 0.05 }),
  miss: () => { tone(330, 0.18, { type: 'sawtooth', vol: 0.05 }); tone(220, 0.3, { type: 'sawtooth', vol: 0.05, delay: 0.14 }); },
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
const fallSec = (cfg) => Math.round(cfg.fall * (PRACTICE ? PRACTICE_SLOW : 1));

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

function renderStart() {
  $('#hello').textContent = (STUDENT ? REC.label(STUDENT) + ' 친구, ' : '') + '하늘에서 내려오는 단어를 듣고, 들은 영어 단어를 써요!';
  $('#practice-tag').hidden = !PRACTICE;
  $('#voice-notice').hidden = voiceState !== 'none';
  setToggle($('#opt-slow'), db.slow);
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
    const cfg = LEVELS[l], open = l <= p.cleared + 1, on = open && l === sel.level;
    const b = el('button', 'lv' + (open ? '' : ' is-locked')); b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    const lines = cfg.max > 1 ? (l === 3 ? ' · 가끔 2줄' : ' · 2줄') : '';
    b.append(el('span', 'lv__n', l + '단계'), el('span', 'lv__d', cfg.cards + '장 · ' + fallSec(cfg) + '초 · ' + cfg.n + '문제' + lines));
    const best = el('span', 'lv__best');
    if (p.best[l]) { best.appendChild(icon('i-star', 'i--star')); best.appendChild(el('span', null, String(p.best[l]))); }
    else if (!open) { best.appendChild(icon('i-lock')); best.appendChild(el('span', null, '잠김')); }
    b.appendChild(best);
    b.setAttribute('aria-label', l + '단계, 뭉치 ' + cfg.cards + '장, ' + cfg.n + '문제' + (open ? '' : ', 잠김') + (p.best[l] ? ', 최고 ' + p.best[l] + '점' : ''));
    b.addEventListener('click', () => {
      if (!open) { toast((p.cleared + 1) + '단계를 먼저 깨 봐요!'); return; }
      sel.level = l; renderLevels();
    });
    box.appendChild(b);
  }
}
$('#opt-slow').addEventListener('click', () => { db.slow = !db.slow; save(); setToggle($('#opt-slow'), db.slow); setToggle($('#slow-btn'), db.slow); });
$('#opt-sfx').addEventListener('click', () => { db.sfx = !db.sfx; save(); setToggle($('#opt-sfx'), db.sfx); sfx('pop'); });
$('#start-btn').addEventListener('click', () => startGame(sel.level));

// 다른 기기에서 깬 단계도 열리게: 기록 서버의 진행을 받아 합친다 (서버가 없거나 실패하면 이 기기 기록만)
async function syncPlayer() {
  if (!REC || !REC.enabled() || !STUDENT) return;
  try {
    const data = await REC.get('/api/player', { student: STUDENT, game: 'listen' });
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
const sky = $('#sky');
const answerEl = $('#answer');
const st = {
  run: 0, sem: '', pool: {}, level: 1, cfg: LEVELS[1], fall: 14, plan: [], next: 0, bunches: [],
  hearts: HEARTS, score: 0, combo: 0, hintsLeft: HINTS, input: '', moves: 0, correct: [], missed: [],
  elapsed: 0, playing: false, paused: false, over: true, lastT: 0, wait: 0, raf: 0, isBest: false,
};

async function startGame(level) {
  if (!wordsOf(sel.sem).length) { toast(FW ? '단어 목록을 아직 불러오지 못했어요' : '단어 파일(js/lib/words.js)을 찾을 수 없어요'); return; }
  // 시작 버튼을 누른 그 순간에 소리를 깨운다(자동 재생 제한)
  audio(); wakeSpeech();
  closeDialog();
  stopLoop(); clearBunches();
  rememberSem(sel.sem); // 이 학생의 마지막 학기
  const run = ++st.run;
  const cfg = LEVELS[level];
  Object.assign(st, {
    sem: sel.sem, pool: poolOf(sel.sem), level, cfg, fall: cfg.fall * (PRACTICE ? PRACTICE_SLOW : 1), plan: [], next: 0, bunches: [],
    hearts: HEARTS, score: 0, combo: 0, hintsLeft: HINTS, moves: 0, correct: [], missed: [],
    elapsed: 0, playing: false, paused: false, over: false, wait: 0, isBest: false,
  });
  setInput('');
  $('#hud-level').textContent = 'LV.' + level;
  $('#hud-sem').textContent = st.sem + ' 학기';
  setToggle($('#slow-btn'), db.slow);
  show('s-game');
  revealFrame();
  updateHud();
  skyMsg('준비!');
  await Promise.all([preloadSem(st.sem), fontsReady()]);
  if (run !== st.run || st.over) return;
  const picOk = (en) => canPic(en, st.sem, cfg.cards);
  st.plan = hasPlan(st.sem) && PICK.buildPlanShare
    ? PICK.buildPlanShare(wordsOf(st.sem), cfg.n, picOk)   // 계획 단어 포함: ⌈n/3⌉ 그림 뭉치 + 나머지 영어·한글
    : PICK.buildPlan(wordsOf(st.sem), cfg.n, picOk);       // 게임 단어만(예전과 같음)
  layout();
  updateHud();
  setTimeout(() => {
    if (run !== st.run || st.over) return;
    skyMsg('');
    st.playing = true;
    st.lastT = performance.now();
    st.wait = 1; // 첫 뭉치는 바로
    st.raf = requestAnimationFrame(frame);
  }, 600);
}
// 포털 안(iframe)에서 열렸으면 게임 창을 화면 맨 위로 올려 아래 키보드까지 보이게 한다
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
function clearBunches() { sky.querySelectorAll('.bunch, .float').forEach((n) => n.remove()); st.bunches = []; }

function frame(t) {
  if (!st.playing) return;
  const dt = Math.min(0.1, Math.max(0, (t - st.lastT) / 1000));
  st.lastT = t;
  if (!st.paused && !st.over) step(dt);
  st.raf = requestAnimationFrame(frame);
}
function falling() { return st.bunches.filter((b) => b.state === 'fall'); }
function step(dt) {
  st.elapsed += dt;
  for (const b of falling()) {
    if (st.over) break;
    b.p = Math.min(1, b.p + dt / st.fall);
    if (!b.midSaid && b.p >= 0.5) { b.midSaid = true; say(b.en); flashSpeaker(b); } // 화면 중간쯤에서 한 번 더
    if (b.p >= 1) miss(b);
  }
  if (!st.over) spawnCheck(dt);
  place();
  if (!st.over && st.next >= st.plan.length && st.plan.length && !falling().length) endGame(true);
}

// 다음 뭉치를 낼 때인가
function spawnCheck(dt) {
  if (st.next >= st.plan.length) return;
  const act = falling();
  if (!act.length) {
    st.wait += dt;
    if (st.wait >= 0.8) spawn(act);
    return;
  }
  if (act.length >= st.cfg.max) return;
  // 가장 최근 뭉치가 gap만큼 내려오고, 화면에서도 한 줄 높이 + 간격만큼 비었을 때 다음 줄
  const newest = act.reduce((a, b) => (b.p < a.p ? b : a));
  if (newest.p >= st.cfg.gap && (newest.y || 0) - TOP >= newest.h + ROW_GAP) spawn(act);
}
function spawn(act) {
  // 함께 떠 있는 뭉치와 정답이 겹치면(bed·bedroom) 뒤에 있는 문제와 순서를 바꾼다
  const ok = (e) => act.every((b) => !PICK.conflicts(b.en, e.en));
  if (!ok(st.plan[st.next])) {
    const j = st.plan.findIndex((e, k) => k > st.next && ok(e));
    if (j < 0) return; // 지금은 낼 수 있는 문제가 없음 → 앞 뭉치가 끝나면
    const t = st.plan[st.next]; st.plan[st.next] = st.plan[j]; st.plan[j] = t;
  }
  const entry = st.plan[st.next];
  st.next += 1;
  st.wait = 0;
  const b = makeBunch(entry);
  st.bunches.push(b);
  sky.appendChild(b.el);
  fitBunch(b);
  b.h = b.el.offsetHeight;
  place();
  say(b.en); flashSpeaker(b); // 뭉치가 나타날 때 한 번
  updateHud();
}

// 뭉치 만들기: 정답 1장 + 비슷한 단어
function makeBunch(entry) {
  const w = INFO[entry.en];
  const n = st.cfg.cards;
  let type = entry.type;
  if (type === 'pic' && !canPic(w.en, st.sem, n)) type = 'en';
  let others;
  if (type === 'en') others = PICK.englishDistractors(w.en, st.sem, st.pool, curatedOf(w.en, st.pool), n - 1);
  else if (type === 'pic') others = PICK.otherWords(w.en, EN_BY_SEM[st.sem], n - 1, hasImg);
  else others = PICK.otherWords(w.en, EN_BY_SEM[st.sem], n - 1, (x) => !sameKo(w.en, x)); // 뜻이 겹치는 단어(look·see)는 빼고
  const options = PICK.shuffle([w.en, ...others]);

  const b = { en: w.en, type, p: 0, h: 0, state: 'fall', midSaid: false, hinted: false, el: null };
  const root = el('button', 'bunch k-' + type); root.type = 'button';
  root.setAttribute('aria-label', KIND[type].name + ' 뭉치, 눌러서 다시 듣기');
  if (noVoice()) { const h = el('span', 'bunch__hint', PICK.letterHint(w.en)); h.lang = 'en'; h.setAttribute('aria-hidden', 'true'); root.appendChild(h); }
  const row = el('span', 'bunch__row');
  const kind = el('span', 'bunch__kind', KIND[type].label); kind.setAttribute('aria-hidden', 'true');
  if (type === 'en') kind.lang = 'en';
  const cards = el('span', 'bunch__cards'); cards.style.setProperty('--n', String(n));
  options.forEach((en) => {
    const c = el('span', 'lcard');
    if (type === 'en') { const t = el('span', 'lcard__en', en); t.lang = 'en'; c.appendChild(t); }
    else if (type === 'ko') c.appendChild(el('span', 'lcard__ko', (INFO[en] || {}).ko || ''));
    else { const img = el('img'); img.src = imgSrc(en); img.alt = ''; img.draggable = false; c.appendChild(img); }
    cards.appendChild(c);
  });
  const spk = el('span', 'bunch__spk'); spk.appendChild(icon('i-speaker'));
  row.append(kind, cards, spk);
  root.appendChild(row);
  root.addEventListener('click', () => { if (b.state === 'fall' && !st.paused) { say(b.en, true); flashSpeaker(b); } });
  b.el = root;
  return b;
}
function flashSpeaker(b) {
  if (!b.el) return;
  b.el.classList.add('saying');
  setTimeout(() => b.el && b.el.classList.remove('saying'), 900);
}

// 카드 크기: 하늘 크기에 맞춰 정한다
function layout() {
  const W = sky.clientWidth, H = sky.clientHeight;
  if (!W || !H) return;
  const n = st.cfg ? st.cfg.cards : 3;
  const gut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gut')) || 16;
  const kindW = W < 600 ? 34 : 46;
  const rowMax = Math.min(W - gut * 2, n === 3 ? 700 : 880);
  const cardW = (rowMax - kindW - 8 * n) / n;
  const ch = Math.round(clamp(Math.min(H * 0.22, cardW * 0.8), 60, 118));
  sky.style.setProperty('--ch', ch + 'px');
  sky.style.setProperty('--row-max', rowMax + 'px');
  sky.style.setProperty('--kind-w', kindW + 'px');
}
// 글자가 카드에 들어가도록 크기 맞추기 (영어 Fredoka 28px 이상, 한글 Jua 24px 이상이 기본, 아주 좁은 화면에서만 줄임)
const measure = document.createElement('canvas').getContext('2d');
function textW(text, font) { measure.font = font; return measure.measureText(text).width || 1; }
function fitBunch(b) {
  b.el.querySelectorAll('.lcard').forEach((card) => {
    const aw = card.clientWidth - 16, ah = card.clientHeight - 10;
    const en = card.querySelector('.lcard__en');
    if (en) {
      const w100 = textW(en.textContent, '600 100px Fredoka, Jua, sans-serif');
      const one = aw / w100 * 100; // 한 줄로 들어가는 글자 크기
      // 최소 12px: 360~430px 휴대폰(포털 안 iframe 포함)의 4장 뭉치에서 classroom·tomorrow 같은 긴 단어가 잘리지 않게
      en.style.fontSize = Math.round(clamp(Math.min(one, ah * 0.75, 40), 12, 40)) + 'px';
      // 12px로도 한 줄에 안 들어갈 때만(포털 안 360px 4장 뭉치의 restaurant·homework) 두 줄을 허락한다.
      // 양 끝이 잘려 "restaurar"처럼 틀린 철자로 보이지 않게. 들어가는 단어는 지금처럼 한 줄(요소에 lang="en"이 있어 하이픈 가능)
      const wrap = one < 12;
      en.style.whiteSpace = wrap ? 'normal' : '';
      en.style.overflowWrap = wrap ? 'anywhere' : '';
      en.style.hyphens = wrap ? 'auto' : '';
      en.style.textAlign = wrap ? 'center' : '';
    }
    const ko = card.querySelector('.lcard__ko');
    if (ko) {
      const font = '400 100px Jua, Fredoka, sans-serif';
      const text = ko.textContent;
      const one = aw / textW(text, font) * 100;                                 // 한 줄로
      const longest = Math.max(...text.split(' ').map((s) => textW(s, font)));
      const two = Math.min(aw / longest * 100, ah / 2.5);                       // 두 줄로
      const size = one >= Math.min(26, ah * 0.6) ? Math.min(one, ah * 0.62, 34) : Math.max(two, Math.min(one, 34));
      let fs = Math.round(clamp(size, 15, 34));
      ko.style.fontSize = fs + 'px';
      // 계획 단어의 긴 뜻(8~10자, 원본 관리자가 고친 뜻 20자까지, Review 2026-12-04): 낱말이 셋 이상이면 세 줄이 되거나
      // 빈칸 없는 긴 낱말이 카드 밖으로 나갈 수 있다. 그때만 아무 데서나 줄을 바꾸고 카드에 들어갈 때까지 줄인다(최소 10px).
      // 게임 단어 뜻(5자까지)은 위 크기 그대로(넘치지 않으므로 아래를 건너뜀)
      ko.style.overflowWrap = ''; ko.style.lineHeight = '';
      const cs = getComputedStyle(card);   // 카드 안쪽(여백을 뺀) 크기와 비교. offset 크기는 변형(transform)의 영향을 받지 않는다
      const iw = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const ih = card.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const over = () => ko.offsetWidth > iw + 0.5 || ko.offsetHeight > ih + 0.5;
      if (over()) {
        ko.style.overflowWrap = 'anywhere'; ko.style.lineHeight = '1.05';
        while (fs > 10 && over()) { fs -= 1; ko.style.fontSize = fs + 'px'; }
      }
    }
  });
}
function place() {
  const H = sky.clientHeight;
  for (const b of st.bunches) {
    if (b.state !== 'fall') continue;
    const travel = Math.max(0, H - b.h - FLOOR - TOP - 2);
    b.y = TOP + b.p * travel;
    b.el.style.transform = 'translate3d(0,' + b.y.toFixed(1) + 'px,0)';
  }
}
function relayout() {
  if (!$('#s-game').classList.contains('active')) return;
  layout();
  st.bunches.forEach((b) => { if (b.state === 'fall') { fitBunch(b); b.h = b.el.offsetHeight; } });
  place();
}
window.addEventListener('resize', relayout);
window.addEventListener('orientationchange', () => setTimeout(relayout, 200));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

// 맞힘: 뭉치 전체가 터짐
function pop(b) {
  b.state = 'pop';
  st.combo += 1;
  const height = Math.round((1 - b.p) * HEIGHT_BONUS);
  const combo = Math.min(COMBO_MAX, (st.combo - 1) * COMBO_STEP);
  const gain = Math.max(0, BASE + height + combo - (b.hinted ? HINT_COST : 0));
  st.score += gain;
  st.correct.push(b.en);
  b.el.classList.add('pop');
  floatText('+' + gain + (combo ? ' COMBO' : ''), b);
  sfx('pop');
  answerMsg('ok', b.en);
  setInput('');
  updateHud();
  setTimeout(() => removeBunch(b), 480);
}
// 놓침: 바닥에서 흐려짐, 하트 -1
function miss(b) {
  b.state = 'miss';
  st.hearts -= 1;
  st.combo = 0;
  st.missed.push(b.en);
  b.el.classList.add('miss');
  const hearts = $('#hearts'); hearts.classList.remove('hit'); void hearts.offsetWidth; hearts.classList.add('hit');
  floatText('놓쳤어요', b, 'miss');
  sfx('miss');
  updateHud();
  setTimeout(() => removeBunch(b), 820);
  if (st.hearts <= 0) endGame(false);
}
function removeBunch(b) {
  if (b.el) b.el.remove();
  st.bunches = st.bunches.filter((x) => x !== b);
}
function floatText(text, b, cls) {
  const f = el('div', 'float' + (cls ? ' ' + cls : ''), text);
  f.style.left = '50%';
  f.style.top = Math.max(4, (b.y || 0) - 30) + 'px'; // 뭉치 바로 위
  sky.appendChild(f);
  setTimeout(() => f.remove(), 900);
}
let skyTimer = 0;
function skyMsg(text, ms) {
  const m = $('#sky-msg');
  m.textContent = text;
  m.classList.toggle('show', !!text);
  clearTimeout(skyTimer);
  if (text && ms) skyTimer = setTimeout(() => m.classList.remove('show'), ms);
}

function updateHud() {
  const h = $('#hearts'); h.textContent = '';
  for (let i = 0; i < HEARTS; i += 1) h.appendChild(icon('i-heart', i < st.hearts ? '' : 'off'));
  h.setAttribute('aria-label', '하트 ' + Math.max(0, st.hearts) + '개');
  $('#score').textContent = String(st.score);
  $('#qcount').textContent = st.next + '/' + (st.plan.length || st.cfg.n);
  $('#hint-left').textContent = String(st.hintsLeft);
  $('#hint-btn').disabled = st.hintsLeft <= 0;
  $('#hint-btn').setAttribute('aria-label', '첫 글자 힌트, ' + st.hintsLeft + '번 남음, 쓰면 그 줄 점수 -' + HINT_COST);
}

/* ---------- 입력 ---------- */
const canType = () => st.playing && !st.over && !st.paused && !dialogOpen;
function setInput(v) { st.input = v; answerEl.value = v; }
function matchFalling(text) {
  const t = text.toLowerCase();
  const hits = falling().filter((b) => b.en === t);
  return hits.sort((a, b) => b.p - a.p)[0] || null;
}
function typeLetter(ch) {
  if (!canType() || st.input.length >= MAX_INPUT) return;
  setInput(st.input + ch);
  const b = matchFalling(st.input); // Enter 없이 바로
  if (b) { st.moves += 1; pop(b); }
}
function backspace() { if (canType()) setInput(st.input.slice(0, -1)); }
function submit() {
  if (!canType() || !st.input) return;
  st.moves += 1;
  const b = matchFalling(st.input);
  if (b) { pop(b); return; }
  st.combo = 0;
  sfx('wrong');
  const box = $('#answer-box'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  setTimeout(() => box.classList.remove('shake'), 340);
  answerMsg('bad', '다시 들어 봐요');
  setInput('');
}
let msgTimer = 0;
function answerMsg(kind, text) {
  const m = $('#answer-msg');
  m.className = 'answer__msg show ' + kind;
  $('#answer-ico').setAttribute('href', kind === 'ok' ? '#i-check' : '#i-x');
  $('#answer-text').textContent = kind === 'ok' ? '정답! ' + text : text;
  clearTimeout(msgTimer); msgTimer = setTimeout(() => { m.className = 'answer__msg'; }, 1100);
}
const lowest = () => falling().sort((a, b) => b.p - a.p)[0] || null;
function useHint() {
  if (!canType()) return;
  const b = lowest();
  if (!b) return;
  if (!b.hinted) {
    if (st.hintsLeft <= 0) { toast('첫 글자 힌트를 모두 썼어요'); return; }
    b.hinted = true; st.hintsLeft -= 1;
    floatText('힌트 -' + HINT_COST, b, 'miss');
  }
  setInput(b.en[0]);
  updateHud();
}

// 화면 키보드 (QWERTY 3줄 + 지우기 + 확인)
const KB_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const keyEls = {};
(function buildKeyboard() {
  const kb = $('#kb');
  KB_ROWS.forEach((letters, r) => {
    const row = el('div', 'kb__row');
    letters.split('').forEach((ch) => {
      const k = el('button', 'key', ch); k.type = 'button'; k.lang = 'en';
      k.setAttribute('aria-label', ch.toUpperCase());
      k.addEventListener('click', () => typeLetter(ch));
      k.addEventListener('mousedown', (e) => e.preventDefault()); // 눌러도 포커스가 남지 않게(실제 키보드와 섞어 쓸 때)
      keyEls[ch] = k; row.appendChild(k);
    });
    if (r === 2) {
      const del = el('button', 'key key--wide'); del.type = 'button'; del.setAttribute('aria-label', '지우기');
      del.appendChild(icon('i-del'));
      del.addEventListener('click', backspace);
      del.addEventListener('mousedown', (e) => e.preventDefault());
      const ok = el('button', 'key key--wide key--ok', '확인'); ok.type = 'button';
      ok.addEventListener('click', submit);
      ok.addEventListener('mousedown', (e) => e.preventDefault());
      keyEls.Backspace = del; keyEls.Enter = ok;
      row.append(del, ok);
    }
    kb.appendChild(row);
  });
})();
function flashKey(name) {
  const k = keyEls[name]; if (!k) return;
  k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 110);
}
// 실제 키보드: 입력칸은 inputmode="none"(태블릿 한글 자판 방지)이라 문서에서 받는다.
// 한글 자판 상태여도 자판 위치(e.code)로 알파벳을 읽는다.
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (dialogOpen) return;
  if (!$('#s-game').classList.contains('active')) return;
  if (e.key === 'Escape') { e.preventDefault(); askQuit(); return; }
  if (!canType()) return;
  let ch = '';
  if (/^[a-zA-Z]$/.test(e.key)) ch = e.key.toLowerCase();
  else if (/^Key[A-Z]$/.test(e.code || '') && !e.isComposing) ch = e.code.slice(3).toLowerCase();
  if (ch) { e.preventDefault(); flashKey(ch); typeLetter(ch); return; }
  if (e.key === 'Backspace') { e.preventDefault(); flashKey('Backspace'); backspace(); }
  else if (e.key === 'Enter') { e.preventDefault(); flashKey('Enter'); submit(); }
  else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); const b = lowest(); if (b) { say(b.en, true); flashSpeaker(b); } }
});

$('#hint-btn').addEventListener('click', useHint);
$('#slow-btn').addEventListener('click', () => { db.slow = !db.slow; save(); setToggle($('#slow-btn'), db.slow); setToggle($('#opt-slow'), db.slow); });

/* ---------- 멈춤·그만 ---------- */
function pause() { if (st.playing && !st.over) { st.paused = true; hush(); } }
function resume() { st.paused = false; st.lastT = performance.now(); const b = lowest(); if (b) say(b.en); }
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
  stopLoop(); hush(); clearBunches(); closeDialog(); skyMsg('');
  renderStart(); show('s-start');
}

/* ---------- 끝 ---------- */
function endGame(cleared) {
  if (st.over) return;
  st.over = true;
  st.bunches.forEach((b) => { if (b.state === 'fall') { b.state = 'stop'; b.el.classList.add('miss'); } });
  hush();
  sfx(cleared ? 'clear' : 'fail');
  skyMsg(cleared ? '성공!' : '하트가 모두 사라졌어요');
  // 이 기기 진행: 성공하면 다음 단계 열림. 최고 점수는 성공한 판만(연습 모드 제외)
  const p = prog(st.sem);
  const prevBest = p.best[st.level] || 0;
  st.isBest = cleared && !PRACTICE && st.score > prevBest;
  if (cleared) p.cleared = Math.max(p.cleared, st.level);
  if (st.isBest) p.best[st.level] = st.score;
  save();
  sendRecord(cleared);
  const run = st.run;
  setTimeout(() => {
    if (run !== st.run) return;
    stopLoop(); clearBunches(); skyMsg('');
    renderEnd(cleared);
    show('s-end');
    $('#end-title').focus({ preventScroll: true });
  }, 1300);
}
// 놓친 단어: 소문자 영어를 ,로 (최대 200자, 단어 중간에서 자르지 않음)
function missedText() {
  let out = '';
  for (const w of [...new Set(st.missed)]) {
    const next = out ? out + ',' + w : w;
    if (next.length > 200) break;
    out = next;
  }
  return out;
}
// 한 판 끝날 때 한 줄. 학생 ID가 없거나(단독 실행) 연습 모드면 보내지 않는다
function sendRecord(cleared) {
  if (!REC || PRACTICE || !STUDENT) return;
  REC.send({
    student: STUDENT, game: 'listen', sem: st.sem, level: st.level, mission: '', words: '',
    score: st.score, cleared, seconds: Math.round(st.elapsed), moves: st.moves, missed: missedText(),
  });
}
function wordItem(en, isMiss) {
  const w = INFO[en] || { en, ko: '' };
  const b = el('button', 'witem' + (isMiss ? ' is-miss' : '')); b.type = 'button';
  if (hasImg(en)) { const img = el('img'); img.src = imgSrc(en); img.alt = ''; img.draggable = false; b.appendChild(img); }
  const t = el('span', 'witem__t');
  const e = el('span', 'witem__en' + (en.length >= 8 ? ' long' : ''), en); e.lang = 'en';
  t.append(e, el('span', 'witem__ko', w.ko));
  b.append(t, icon('i-speaker'));
  b.setAttribute('aria-label', en + ' ' + w.ko + ' 발음 듣기');
  b.addEventListener('click', () => say(en, true));
  return b;
}
function fillList(box, list, isMiss, empty) {
  box.textContent = '';
  if (!list.length) { box.appendChild(el('p', 'wlist__empty', empty)); return; }
  list.forEach((en) => box.appendChild(wordItem(en, isMiss)));
}
function renderEnd(cleared) {
  $('#end-art').setAttribute('href', cleared ? '#art-win' : '#art-lose');
  $('#end-title').textContent = cleared ? (st.level === 5 ? st.sem + ' 학기 5단계까지 성공!' : st.level + '단계 성공!') : '아쉬워요! 다시 해 볼까요?';
  $('#end-sub').textContent = st.sem + ' 학기 · ' + st.level + '단계' + (PRACTICE ? ' · 연습 모드(기록하지 않음)' : '');
  $('#end-score').textContent = String(st.score);
  $('#end-best').hidden = !st.isBest;
  const used = HINTS - st.hintsLeft;
  $('#end-calc').textContent = '맞힌 단어 ' + st.correct.length + '개 · 놓친 단어 ' + st.missed.length + '개 · 남은 하트 ' + Math.max(0, st.hearts)
    + '개 · 첫 글자 힌트 ' + used + '번 · ' + Math.round(st.elapsed) + '초';
  $('#ok-count').textContent = String(st.correct.length);
  $('#miss-count').textContent = String(st.missed.length);
  fillList($('#ok-list'), st.correct, false, '맞힌 단어가 없어요.');
  fillList($('#miss-list'), st.missed, true, '놓친 단어가 없어요. 대단해요!');
  const hasNext = cleared && st.level < 5;
  $('#next-btn').hidden = !hasNext;
  $('#again-btn').classList.toggle('btn--primary', !hasNext);
  sel.sem = st.sem;
  sel.level = hasNext ? st.level + 1 : st.level;
}
$('#next-btn').addEventListener('click', () => startGame(st.level + 1));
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
  else if (!PICK) toast('게임 파일(listen/pick.js)을 불러오지 못했어요', 5000);
});
})();
