// 단어 목록 — #/words (교사만)
// - 2022 개정 교육과정 초등 권장 단어 799개(data/basic-words-2022.js, 학년 구분 없음)를 원문 순서대로 모두 보여 주고,
//   게임 단어와 맞춰 게임 학기·뜻·그림 있음/없음을 붙인다.
// - 학기 배정(계획): 799개 모두에 data/word-plan-2022.js의 추정 학기·뜻을 기본값으로 붙이고, 원본 서버(WORD_REQUEST_URL)의
//   GET /api/word-plan(원본 관리자가 고친 값, 3초 제한, 실패하면 기본값만)을 덮어 합친다. 뜻은 게임 뜻 > 고친 뜻 > 기본 뜻.
//   학년(3·4학년 / 5·6학년)·학기(3-1…6-2 칩)를 고르면 그 학기에 배정된 단어(게임 학기 + 계획 학기)만 보인다.
//   학년군별 "권장 300 / 배정 n"을 보여 준다(2022 개정: 3~4·5~6학년군 각 300단어 이내 권장, 넘으면 주의 색).
// - 원본 관리자(받은 요청 보기와 같은 조건)는 학기 태그를 눌러 계획 학기·뜻을 고친다(원본 서버 시트 '배정' 탭). 편집 칸은 하나를 다시 쓴다.
// - 게임 단어: window.FunEngWords(공통 단어 한 겹)가 있으면 sets()/list(key)/hasImage(en)을, 없으면 이 화면에서만
//   memory/words.js·listen/images.js를 불러와 window.WORDS·window.LISTEN_IMAGES로 계산한다.
// - 계획 학기 단어도 게임 4종에 나온다(config.js GAME_WORDS "plan", js/lib/words.js가 게임 페이지에서만 합침. 이 화면은 합치지 않아
//   표·숫자는 게임 단어 160개 기준 그대로다). 게임에 넣지 않는 계획 단어(R1·R3·R4·R5)에는 FunEngWords.planRule로 "게임 제외 (이유)"를 단다.
//   그래서 게임 단어 160개는 "그림 단어(게임 기본)", 그 밖은 "그림 단어 아님"이라고 부른다(요청 칸 기준은 그대로: 게임 단어가 아닌 줄).
// - 게임 단어가 아닌 단어를 고르거나 목록에 없는 단어를 직접 적어 원본 관리자에게 요청한다(단어만. 그림은 원본 관리자가 만든다).
//   보내는 곳은 config.js의 WORD_REQUEST_URL(js/services/sheet/words.js). 비어 있으면 요청 막대를 숨긴다.
// - 이 사이트의 기록 서버가 요청 서버와 같으면(원본 사이트) 위쪽에 "받은 요청 보기"를 둔다.
// - 화면에 넣는 글자는 모두 html`` 태그 함수로 이스케이프한다. 799줄은 표 하나로 한 번에 그리고, 거르기는 줄의 hidden만 바꾼다.
import { html } from '../lib/html.js';
import { icon, logo, backButton } from '../ui/parts.js';
import { words as reqApi } from '../services/index.js';
import {
  WORD_RE, MAX_WORDS, NOTE_MAX, PLAN_SET_RE, PLAN_KO_MAX, cleanWord, isBannedWord, hasBadChars,
} from '../services/sheet/words.js';

const SET_RE = /^[1-6]-[12]$/;
const SEMS = ['3-1', '3-2', '4-1', '4-2', '5-1', '5-2', '6-1', '6-2'];
const BAND_MAX = 300; // 2022 개정 교육과정: 3~4학년군·5~6학년군 각 300단어 이내 권장
const BANDS = [{ id: '34', label: '3·4학년' }, { id: '56', label: '5·6학년' }];
const TAB_KEY = 'funeng.words.tab';
const SEM_KEY = 'funeng.words.sem';
const LAYER_WAIT_MS = 3000;
const SEARCH_DELAY_MS = 150;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const TABS = [
  { id: 'all', label: '전체' },
  { id: 'b34', label: '3·4학년', band: '34' },
  { id: 'b56', label: '5·6학년', band: '56' },
  { id: 'none', label: '그림 단어 아님' },
];
const DONE_TEXT = '요청을 보냈어요. 원본 관리자가 모아서 그림과 함께 넣어요(반영되면 원본 사이트에 나타나요).';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const bandOf = (set) => (/^[34]-/.test(set) ? '34' : /^[56]-/.test(set) ? '56' : '');
// 계획 학기 단어도 게임에 나오는가 (config.js GAME_WORDS: 없거나 "plan"이면 예, "game"이면 게임 단어 160개만)
const planInGame = () => {
  const c = (typeof window !== 'undefined' && window.FUNENG_CONFIG) || {};
  return String(c.GAME_WORDS ?? '').trim().toLowerCase() !== 'game';
};
// 계획 단어를 게임에 넣지 않는 이유 (js/lib/words.js planRule의 R1·R3·R4·R5만. 'dup'은 이미 게임 단어라 표시하지 않음)
const SKIP_REASON = {
  format: { text: '글자 모양', title: '한 글자(a·I)나 하이픈·대문자가 든 단어는 게임에 넣지 않아요' },
  plural: { text: '복수형이 게임 단어', title: '복수형(예: shoes)이 이미 게임 단어라서 원형은 게임에 넣지 않아요' },
  'same-meaning': { text: '같은 학기 같은 뜻', title: '같은 학기 게임 단어와 뜻이 똑같아서 게임에 넣지 않아요' },
  skip: { text: '제외 목록', title: '초등 게임에 맞지 않아 게임 제외 목록에 넣은 단어예요' },
};
function skipOf(r) {
  const layer = window.FunEngWords;
  if (!planInGame() || !r.plan || !layer || typeof layer.planRule !== 'function') return null;
  try { return SKIP_REASON[layer.planRule(r.word, r.plan, r.koPlan)] || null; } catch { return null; }
}

// ---- 불러오기 ----

const scriptJobs = new Map();
function loadScript(src) {
  if (!scriptJobs.has(src)) {
    scriptJobs.set(src, new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => { scriptJobs.delete(src); resolve(false); }; // 다음에 다시 시도할 수 있게
      document.head.appendChild(s);
    }));
  }
  return scriptJobs.get(src);
}

// 교육과정 단어 799개 → [[표제어, 관련형], …] | null
async function loadBasic() {
  if (!Array.isArray(window.BASIC_WORDS_2022)) await loadScript('data/basic-words-2022.js');
  const list = window.BASIC_WORDS_2022;
  if (!Array.isArray(list)) return null;
  return list.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && x[0].trim());
}

// 학기 배정 기본값 (data/word-plan-2022.js) → { ok, plan: { 단어: [학기, 뜻] } }
async function loadPlanFile() {
  const isPlan = (p) => Boolean(p) && typeof p === 'object' && !Array.isArray(p);
  if (!isPlan(window.WORD_PLAN_2022)) await loadScript('data/word-plan-2022.js');
  const plan = window.WORD_PLAN_2022;
  return isPlan(plan) ? { ok: true, plan } : { ok: false, plan: {} };
}

// 기본값 파일에서 한 단어 → [학기, 뜻] | null
function planDefault(file, word) {
  const v = Object.prototype.hasOwnProperty.call(file, word) ? file[word] : null;
  if (!Array.isArray(v) || !PLAN_SET_RE.test(String(v[0]))) return null;
  return [String(v[0]), typeof v[1] === 'string' ? v[1].trim() : ''];
}

// 게임 단어 → { words:[{ en, ko, set }], hasImage(en) }
async function loadGame() {
  const layer = window.FunEngWords;
  if (layer && typeof layer.sets === 'function' && typeof layer.list === 'function') {
    try {
      if (typeof layer.ready === 'function') await Promise.race([layer.ready(), sleep(LAYER_WAIT_MS)]);
    } catch { /* 지금 있는 단어로 */ }
    try {
      const keys = (layer.sets() || []).map((s) => (s && typeof s === 'object' ? s.key : s)).filter((k) => SET_RE.test(String(k)));
      const words = [];
      for (const key of keys) {
        for (const w of layer.list(key) || []) {
          if (w && typeof w.en === 'string' && w.en.trim()) words.push({ en: w.en.trim(), ko: String(w.ko ?? ''), set: key });
        }
      }
      if (words.length) {
        const has = typeof layer.hasImage === 'function' ? (en) => { try { return Boolean(layer.hasImage(en)); } catch { return false; } } : () => false;
        return { words, hasImage: has };
      }
    } catch { /* 아래 파일로 */ }
  }
  await Promise.all([
    window.WORDS ? true : loadScript('memory/words.js'),
    Array.isArray(window.LISTEN_IMAGES) ? true : loadScript('listen/images.js'),
  ]);
  const all = window.WORDS && typeof window.WORDS === 'object' ? window.WORDS : {};
  const images = new Set((Array.isArray(window.LISTEN_IMAGES) ? window.LISTEN_IMAGES : []).map((x) => String(x).toLowerCase()));
  const words = [];
  for (const key of Object.keys(all).filter((k) => SET_RE.test(k)).sort()) {
    for (const w of Array.isArray(all[key]) ? all[key] : []) {
      if (Array.isArray(w) && typeof w[0] === 'string' && w[0].trim()) words.push({ en: w[0].trim(), ko: String(w[1] ?? ''), set: key });
    }
  }
  return { words, hasImage: (en) => images.has(String(en).toLowerCase()) };
}

// 게임 단어가 표제어의 파생형·복합어일 때 찾아볼 기본형 후보 (앞쪽이 먼저)
// 예: teacher→teach, dancer→dance, artist→art, scientist→science, sunny→sun, rainy→rain,
//     camping→camp, shoes→shoe, bedroom→bed(+room), classroom→class(+room)
export function baseCandidates(word) {
  const w = String(word).toLowerCase();
  const out = [];
  const add = (s) => { if (s && s.length >= 2 && s !== w && !out.includes(s)) out.push(s); };
  const undouble = (s) => (s.length > 2 && s.at(-1) === s.at(-2) ? s.slice(0, -1) : s);
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s')) add(w.slice(0, -1));
  if (w.endsWith('er')) { add(w.slice(0, -2)); add(w.slice(0, -1)); add(undouble(w.slice(0, -2))); }
  if (w.endsWith('tist')) add(`${w.slice(0, -4)}ce`);
  if (w.endsWith('ist')) add(w.slice(0, -3));
  if (w.endsWith('ing')) { add(w.slice(0, -3)); add(`${w.slice(0, -3)}e`); add(undouble(w.slice(0, -3))); }
  if (w.endsWith('y')) { add(w.slice(0, -1)); add(undouble(w.slice(0, -1))); }
  return out;
}

// 교육과정 목록 + 게임 단어 → 표의 줄들 (영어 비교는 소문자)
// 1) 표제어(원문의 / 표기 포함)와 같은 단어  2) 괄호 안 관련형과 같은 단어
// 3) 파생형(baseCandidates)  4) 두 표제어를 이은 복합어(bedroom = bed + room, 앞 단어 줄에 연결)
export function joinWords(basic, game) {
  const rows = basic.map(([head, rel], i) => {
    const variants = head.split('/').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const relText = String(rel ?? '').trim();
    const related = relText.split(/[,/]/).map((s) => s.trim().toLowerCase()).filter((s) => /^[a-z][a-z' -]*$/.test(s));
    return { i, n: i + 1, head: head.trim(), rel: relText, variants, related, word: variants[0] || '', hits: [] };
  });
  const byHead = new Map();
  const byRel = new Map();
  rows.forEach((r) => {
    r.variants.forEach((v) => { if (!byHead.has(v)) byHead.set(v, r); });
    r.related.forEach((v) => { if (!byRel.has(v)) byRel.set(v, r); });
  });
  const findRow = (en) => {
    if (byHead.has(en)) return { row: byHead.get(en), how: '' };
    if (byRel.has(en)) return { row: byRel.get(en), how: 'form' };
    for (const c of baseCandidates(en)) if (byHead.has(c)) return { row: byHead.get(c), how: 'form' };
    for (let k = 2; k <= en.length - 2; k += 1) {
      const a = en.slice(0, k);
      const b = en.slice(k);
      if (byHead.has(a) && byHead.has(b)) return { row: byHead.get(a), how: 'form' };
    }
    return null;
  };
  const outsideWords = [];
  for (const w of game.words) {
    const en = w.en.toLowerCase();
    const found = findRow(en);
    if (found) found.row.hits.push({ ...w, form: found.how ? w.en : '' });
    else outsideWords.push(w);
  }
  for (const r of rows) {
    const sets = [...new Set(r.hits.map((h) => h.set))].sort();
    r.sets = sets;
    r.forms = [...new Set(r.hits.map((h) => h.form).filter(Boolean))];
    r.ko = [...new Set(r.hits.map((h) => h.ko.trim()).filter(Boolean))].join(', ');
    r.hasImage = r.variants.some((v) => game.hasImage(v)) || r.hits.some((h) => game.hasImage(h.en));
    r.letter = r.head.charAt(0).toUpperCase();
    r.b34 = sets.some((s) => bandOf(s) === '34');
    r.b56 = sets.some((s) => bandOf(s) === '56');
    r.text = `${r.head} ${r.rel} ${r.forms.join(' ')} ${r.ko}`.toLowerCase();
    delete r.hits;
  }
  const outside = outsideWords
    .map((w) => ({ en: w.en, ko: w.ko, set: w.set, hasImage: game.hasImage(w.en), band: bandOf(w.set), text: `${w.en} ${w.ko}`.toLowerCase() }));
  const assigned = rows.filter((r) => r.sets.length).length;
  return {
    rows,
    outside,
    gameTotal: game.words.length,
    summary: { total: rows.length, assigned, image: rows.filter((r) => r.hasImage).length, unassigned: rows.length - assigned },
  };
}

// 줄에 학기 배정(계획)을 붙인다. def: 기본값 [학기, 뜻] | null, fix: 원본 관리자가 고친 값 [학기, 뜻('' = 기본 뜻)] | null
// sems: 이 줄이 보이는 학기 = 게임 학기 + 계획 학기. 학년 탭·학기 칩·학년군 "배정 n"은 모두 이것으로 센다.
export function setPlan(r, def, fix) {
  r.def = def || null;
  r.planDef = def ? def[0] : '';
  r.koDef = def ? def[1] : '';
  r.fixed = Boolean(fix);
  r.fixSet = fix ? fix[0] : '';
  r.fixKo = fix ? fix[1] : '';
  r.plan = r.fixSet || r.planDef;
  r.koPlan = r.fixKo || r.koDef;
  r.sems = [...new Set([...r.sets, ...(r.plan ? [r.plan] : [])])].sort();
  r.b34 = r.sems.some((s) => bandOf(s) === '34');
  r.b56 = r.sems.some((s) => bandOf(s) === '56');
  r.text = `${r.head} ${r.rel} ${r.forms.join(' ')} ${r.ko} ${r.koPlan}`.toLowerCase();
  r.skip = skipOf(r);
  return r;
}

function readTab() {
  try {
    const t = window.sessionStorage.getItem(TAB_KEY);
    return TABS.some((x) => x.id === t) ? t : 'all';
  } catch { return 'all'; }
}
function saveTab(id) {
  try { window.sessionStorage.setItem(TAB_KEY, id); } catch { /* 기억하지 않음 */ }
}
function readSem() {
  try {
    const v = window.sessionStorage.getItem(SEM_KEY);
    return SEMS.includes(v) ? v : '';
  } catch { return ''; }
}
function saveSem(v) {
  try { window.sessionStorage.setItem(SEM_KEY, v); } catch { /* 기억하지 않음 */ }
}

export const title = () => '단어 목록';

export async function load() {
  const [basic, game, file, remote] = await Promise.all([
    loadBasic(),
    loadGame(),
    loadPlanFile(),
    reqApi.loadPlan().catch(() => ({ ok: false, error: 'NETWORK' })),
  ]);
  if (!basic || !basic.length) return { ok: false };
  const joined = joinWords(basic, game);
  const fixes = remote && remote.ok ? remote.plan : new Map();
  joined.rows.forEach((r) => setPlan(r, planDefault(file.plan, r.word), fixes.get(r.word) || null));
  const tab = readTab();
  let sem = readSem();
  if (sem && ((tab === 'b34' && bandOf(sem) !== '34') || (tab === 'b56' && bandOf(sem) !== '56'))) sem = '';
  return {
    ok: true,
    ...joined,
    gameCount: game.words.length,
    tab,
    sem,
    planFile: file.ok,
    planInGame: planInGame(),
    remote: { ok: Boolean(remote && remote.ok), error: remote && !remote.ok ? String(remote.error || '') : '' },
    requestOn: Boolean(reqApi.requestUrl()),
    canSee: reqApi.canSeeRequests(),
    canEdit: reqApi.canEditPlan(),
    requested: reqApi.readRequested(),
  };
}

// ---- 조각 ----

// 학기 칸: 게임 학기(진한 태그) + 게임과 다른 계획 학기(연한 점선 + "계획") + 고친 값이면 "고침" + 게임에 넣지 않는 계획 단어면 "게임 제외 (이유)".
// 원본 관리자에게는 칸 전체가 고치기 단추가 된다.
function setCell(r, canEdit) {
  const tags = html`${r.sets.map((s) => html`<span class="wset wset--${bandOf(s) || 'x'}">${s}</span>`)}${r.plan && !r.sets.includes(r.plan) ? html`<span class="wset wset--plan wset--p${bandOf(r.plan)}">${r.plan} <small>계획</small></span>` : ''}${!r.sets.length && !r.plan ? html`<span class="wset wset--none">미정</span>` : ''}${r.fixed ? html`<small class="wfix">고침</small>` : ''}${r.skip ? html`<small class="wskip" title="${r.skip.title}">게임 제외 (${r.skip.text})</small>` : ''}`;
  if (!canEdit) return tags;
  return html`<button type="button" class="wset-btn" data-edit="${r.i}" aria-haspopup="dialog"><span class="sr-only">${r.head} 학기 배정 고치기. 지금: </span>${tags}<span class="wset-btn__pen" aria-hidden="true">✎</span></button>`;
}

// 뜻 칸: 게임 뜻 > 고친 뜻 > 기본 뜻
const koCell = (r) => html`${r.forms.length ? html`<small class="wt-form">게임: <span lang="en">${r.forms.join(', ')}</span></small> ` : ''}${r.ko || r.koPlan}`;

const imageTag = (has) => (has ? html`<span class="wimg wimg--yes">그림 있음</span>` : html`<span class="wimg">그림 없음</span>`);

// 요청 칸: 게임 단어(그림 단어)가 아닌 줄에만 고르기 칸
function pickCell(r, requestOn, requested) {
  if (!requestOn || r.sets.length) return '';
  if (requested.has(r.word)) return html`<span class="wtag wtag--done">요청함</span>`;
  return html`<label class="wpick"><input type="checkbox" value="${r.i}"><span class="sr-only">${r.head} 요청할 단어로 고르기</span></label>`;
}

function tableRow(r, d) {
  return html`<tr data-i="${r.i}"><td class="wt-n">${r.n}</td><td class="wt-en"><span lang="en" class="wt-head">${r.head}</span>${r.rel ? html`<small lang="en" class="wt-rel">(${r.rel})</small>` : ''}</td><td class="wt-set">${setCell(r, d.canEdit)}</td><td class="wt-ko">${koCell(r)}</td><td class="wt-img">${imageTag(r.hasImage)}</td>${d.requestOn ? html`<td class="wt-pick">${pickCell(r, true, d.requested)}</td>` : ''}</tr>`;
}

function outsideItem(w, idx) {
  return html`<li class="wout__item" data-o="${idx}"><span lang="en" class="wout__en">${w.en}</span><span class="wset wset--${w.band || 'x'}">${w.set}</span><span class="wout__ko">${w.ko}</span>${imageTag(w.hasImage)}</li>`;
}

function adminBox() {
  return html`
    <details class="wadmin" id="w-admin">
      <summary>${icon('i-check')}<span>받은 요청 보기 <small>(원본 관리자)</small></span></summary>
      <div class="wadmin__body" id="w-admin-body"><p class="wempty">펼치면 받은 요청을 불러와요.</p></div>
    </details>`;
}

// 학년군별 "권장 300 / 배정 n" (n은 mount에서 센다)
function bandBox() {
  return html`<ul class="wband" aria-label="학년군별 배정 단어 수">${BANDS.map((b) => html`<li class="wband__item" data-band="${b.id}"><span class="wband__name">${b.label}</span><span class="wband__nums">권장 <b>${BAND_MAX}</b> / 배정 <b class="wband__n" id="w-band-${b.id}">0</b></span><small class="wband__over" id="w-band-${b.id}-over"></small></li>`)}</ul>`;
}

// 배정 파일·원본 서버 상태 안내
function planNote(d) {
  if (!d.planFile) {
    return html`<p class="wnote wnote--warn" data-state="plan-file">${icon('i-alert')}<span>학기 배정 파일(data/word-plan-2022.js)을 불러오지 못해 게임 학기만 보여요. 새로고침해 주세요.</span></p>`;
  }
  if (!d.remote.ok && d.remote.error !== 'DISABLED') {
    const old = d.remote.error === 'NOT_FOUND';
    // 원본 관리자: 고친 값을 못 불러온 채 내려받으면 고친 값이 빠진 파일이 되므로 내려받기를 끈다(아래 #w-plan-dl)
    const admin = !d.canEdit ? '' : old ? ' 원본 서버를 새 server.js로 다시 배포하면 고칠 수 있어요.'
      : ' 고친 값이 빠지지 않게, 새로고침해서 불러오기 전에는 배정 내려받기를 할 수 없어요.';
    return html`<p class="wnote" data-state="plan-remote">${icon('i-alert')}<span>원본 서버에서 고친 학기 배정을 불러오지 못해 기본 배정으로 보여요.${admin}</span></p>`;
  }
  return '';
}

// 원본 관리자: 학기 배정 고치기 칸 (하나를 다시 쓴다)
function editDialog() {
  return html`
    <dialog class="wedit" id="w-edit" aria-labelledby="w-edit-h">
      <form class="wedit__form" id="w-edit-form" novalidate>
        <h2 class="wedit__h" id="w-edit-h"><span lang="en" id="w-edit-word"></span> 학기 배정 고치기</h2>
        <p class="wedit__info" id="w-edit-info"></p>
        <p class="wedit__game" id="w-edit-game" hidden></p>
        <fieldset class="wedit__sems">
          <legend>계획 학기</legend>
          <div class="wedit__grid">${SEMS.map((s) => html`<label class="wedit__sem wedit__sem--${bandOf(s)}"><input type="radio" name="w-edit-sem" value="${s}"><span>${s}</span></label>`)}</div>
        </fieldset>
        <div class="field wedit__field">
          <label for="w-edit-ko">뜻 <small id="w-edit-ko-hint"></small></label>
          <input class="input" id="w-edit-ko" maxlength="${PLAN_KO_MAX}" autocomplete="off">
        </div>
        <p class="wedit__msg" id="w-edit-msg" role="status" aria-live="polite"></p>
        <div class="wedit__btns">
          <button type="submit" class="btn btn--sm btn--cobalt" id="w-edit-save"><span class="spin" aria-hidden="true"></span>${icon('i-check')}<span class="btn__text">저장</span></button>
          <button type="button" class="btn btn--sm" id="w-edit-reset">${icon('i-refresh')}<span>기본값으로</span></button>
          <button type="button" class="btn btn--sm" id="w-edit-close">${icon('i-x')}<span>닫기</span></button>
        </div>
      </form>
    </dialog>`;
}

function requestBar() {
  return html`
    <form class="wreq" id="w-req" novalidate aria-labelledby="w-req-h">
      <h2 class="sr-only" id="w-req-h">원본에 단어 요청하기</h2>
      <div class="wreq__sel">
        <p class="wreq__count">선택한 단어 <b id="w-req-n">0</b>개</p>
        <button type="button" class="btn btn--sm wreq__clear" id="w-req-clear" aria-label="선택 비우기" hidden>${icon('i-x')}<span class="wreq__clear-t">비우기</span></button>
        <p class="wreq__list" id="w-req-list" lang="en"></p>
      </div>
      <button type="button" class="btn btn--sm wreq__more" id="w-req-more" aria-expanded="false" aria-controls="w-req-fields">직접 적기<span class="wreq__more-x">·메모</span></button>
      <button type="submit" class="btn btn--sm btn--cobalt wreq__send" id="w-req-send"><span class="spin" aria-hidden="true"></span>${icon('i-arrow')}<span class="btn__text">요청 보내기</span></button>
      <div class="wreq__fields" id="w-req-fields">
        <div class="field wreq__field">
          <label for="w-req-extra">직접 적기 <small>(목록에 없는 단어, 쉼표로 여러 개)</small></label>
          <input class="input" id="w-req-extra" lang="en" maxlength="400" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="예: penguin, koala">
        </div>
        <div class="field wreq__field">
          <label for="w-req-note">메모 <small>(선택, ${NOTE_MAX}자)</small></label>
          <input class="input" id="w-req-note" maxlength="${NOTE_MAX}" autocomplete="off" placeholder="예: 5학년 3단원">
        </div>
      </div>
      <p class="wreq__msg" id="w-req-msg" role="status" aria-live="polite"></p>
    </form>`;
}

export function view(d) {
  const head = html`
  <header class="subbar">
    ${backButton({ href: '#/dashboard', text: '대시보드' })}
    ${logo({ teacher: true, hideEnglishOnSmall: true })}
  </header>`;
  if (!d || !d.ok) {
    return html`
<div class="screen" data-screen="words">
  ${head}
  <main class="words" id="main" tabindex="-1">
    <h1 class="h-lg" tabindex="-1">단어 목록</h1>
    <p class="wnote wnote--warn" role="alert">${icon('i-alert')}<span>교육과정 단어 파일(data/basic-words-2022.js)을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 불러와 주세요.</span><button class="btn btn--sm" type="button" data-action="retry">${icon('i-refresh')}<span>다시 불러오기</span></button></p>
  </main>
</div>`;
  }
  const s = d.summary;
  return html`
<div class="screen" data-screen="words">
  ${head}
  <main class="words${d.requestOn ? ' words--req' : ''}" id="main" tabindex="-1">
    <div class="words__head">
      <h1 class="h-lg" tabindex="-1">단어 목록 <span class="words__sub">· 교육과정 권장 단어 ${s.total}개</span></h1>
      <p class="words__lead">2022 개정 영어과 교육과정이 초등학교에서 쓰기를 권장하는 기본 어휘예요. 교육과정은 학년을 나누지 않아서, 게임에 들어간 학기(진한 태그)와 계획 학기(점선 태그, 추정 배정)를 함께 보여 줘요. 학년·학기를 고르면 그 학기에 배정된 단어만 보여요. 게임에 아직 없는 단어는 골라서 원본 관리자에게 요청할 수 있어요.</p>
    </div>

    ${d.canSee ? adminBox() : ''}

    <ul class="wsum" aria-label="요약">
      <li><span>전체</span><b>${s.total}</b></li>
      <li><span>그림 단어(게임 기본)</span><b>${s.assigned}</b></li>
      <li><span>그림 있음</span><b>${s.image}</b></li>
      <li><span>그림 단어 아님</span><b>${s.unassigned}</b></li>
    </ul>
    ${bandBox()}
    <p class="words__hint wband__hint" id="w-band-hint">학기 배정은 계획(추정)이에요. 교육과정은 학년별 단어를 정하지 않고 학년군마다 ${BAND_MAX}단어 이내를 권장해요. sun(4-1)·sunny(6-1)처럼 한 단어가 두 학년군 게임에 나오면 양쪽에 세요.<span id="w-fix-count"></span></p>
    ${d.planInGame ? html`<p class="words__hint" data-state="plan-game">계획 학기 단어도 게임에 나와요(그림이 없으면 소리 카드·글자 문제). 게임에 넣지 않는 단어는 <small class="wskip">게임 제외</small>로 보여요.</p>` : ''}
    ${planNote(d)}
    ${d.canEdit ? html`<div class="wplanadmin"><button type="button" class="btn btn--sm" id="w-plan-dl"${d.planFile && d.remote.ok ? '' : html` disabled`}>${icon('i-download')}<span>배정 내려받기</span></button><p>원본 관리자: 학기 태그를 누르면 계획 학기·뜻을 고쳐요(원본 서버 시트 <b>배정</b> 탭). 내려받은 파일로 저장소 <code>data/word-plan-2022.js</code>를 바꾸면 기본값이 돼요.</p></div>` : ''}

    <div class="wtools">
      <div class="wtools__row"><span class="wtools__label" id="w-tabs-l">학년</span><div class="chips" role="group" aria-labelledby="w-tabs-l" id="w-tabs">${TABS.map((t) => html`<button type="button" class="fchip" data-tab="${t.id}" aria-pressed="${t.id === d.tab ? 'true' : 'false'}">${t.label}</button>`)}</div></div>
      <div class="wtools__row"><span class="wtools__label" id="w-sems-l">학기</span><div class="chips wsems" role="group" aria-labelledby="w-sems-l" id="w-sems"><button type="button" class="fchip wsem" data-sem="" aria-pressed="${d.sem ? 'false' : 'true'}">모든 학기<span class="wsem__n" data-n="all"></span></button>${SEMS.map((x) => html`<button type="button" class="fchip wsem wsem--${bandOf(x)}" data-sem="${x}" aria-pressed="${x === d.sem ? 'true' : 'false'}">${x}<span class="wsem__n" data-n="${x}"></span></button>`)}</div></div>
      <div class="wsearch">
        <label class="sr-only" for="w-q">영어나 뜻으로 찾기</label>
        <input class="input" type="search" id="w-q" placeholder="영어나 뜻으로 찾기" autocomplete="off" autocapitalize="none" spellcheck="false">
      </div>
    </div>

    <nav class="waz" aria-label="첫 글자로 가기"><div class="waz__row">${LETTERS.map((L) => html`<button type="button" class="waz__b" data-letter="${L}" lang="en">${L}</button>`)}</div></nav>

    <p class="wcount" id="w-count" aria-live="polite"></p>
    <table class="wtable${d.requestOn ? ' wtable--pick' : ''}">
      <caption class="sr-only">교육과정 권장 단어 ${s.total}개와 학기 배정(게임 학기, 계획 학기)</caption>
      <thead><tr><th class="wt-n" scope="col">번호</th><th class="wt-en" scope="col">영어</th><th class="wt-set" scope="col">학기 배정</th><th class="wt-ko" scope="col">뜻</th><th class="wt-img" scope="col">그림</th>${d.requestOn ? html`<th class="wt-pick" scope="col">요청</th>` : ''}</tr></thead>
      <tbody id="w-body">${d.rows.map((r) => tableRow(r, d))}</tbody>
    </table>
    <p class="wempty" id="w-empty" hidden>찾는 단어가 없어요. 목록에 없는 단어는 아래 <b>직접 적기</b>로 요청할 수 있어요.</p>

    <section class="wout" aria-labelledby="w-out-h">
      <div class="sec-head"><h2 class="sec-title" id="w-out-h">교육과정 목록 밖 게임 단어</h2><p class="words__count" id="w-out-count"></p></div>
      <p class="words__hint">게임에는 있지만 799개 표제어와 철자가 같지 않은 단어예요. teacher(teach + -er), shoes(shoe의 복수)처럼 교육과정이 표제어에 포함한다고 보는 형태도 여기에 보여요.</p>
      ${d.outside.length ? html`<ul class="wout__list" id="w-out">${d.outside.map(outsideItem)}</ul>` : ''}
      <p class="wempty" id="w-out-empty"${d.outside.length ? html` hidden` : ''}>해당하는 단어가 없어요.</p>
    </section>

    ${d.requestOn ? requestBar() : html`<p class="wnote wreq-off" data-state="off">${icon('i-alert')}<span>요청 기능이 꺼져 있어요.</span></p>`}
    ${d.canEdit ? editDialog() : ''}
  </main>
</div>`;
}

// ---- 동작 ----

const ADMIN_ERRORS = {
  NETWORK: '원본 서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.',
  BAD_RESPONSE: '원본 서버의 답을 읽지 못했어요.',
  TOO_MANY: '요청이 너무 많아요. 1~2분 뒤에 다시 해 주세요.',
  NOT_FOUND: '이 서버가 아직 단어 요청을 몰라요. 새 server.js로 다시 배포해 주세요.',
  NOT_CONFIGURED: '서버의 비밀값(SHEET_ID 등)이 아직 설정되지 않았어요.',
  SHEET_ERROR: '서버가 구글 시트를 열지 못했어요. 시트 공유 설정을 확인해 주세요.',
};

function sendErrorText(res) {
  const e = res && res.error;
  if (e === 'TOO_MANY') {
    if (res.scope === 'day') return '오늘 원본 서버가 받을 수 있는 요청이 다 찼어요. 내일 다시 보내 주세요.';
    if (res.scope === 'ip-day') return '오늘 이 학교(같은 인터넷)에서 보낼 수 있는 요청이 다 찼어요. 내일 다시 보내 주세요.';
    return '요청이 너무 많아요. 1분 뒤에 다시 보내 주세요.';
  }
  if (e === 'BAD_VALUE' && res.field === 'words') {
    return res.word
      ? `잘못된 단어가 있어요: ${res.word} — 영어 소문자로 24자까지(띄어쓰기·하이픈·' 가능) 적어 주세요.`
      : `요청할 단어는 한 번에 1~${MAX_WORDS}개예요.`;
  }
  if (e === 'BAD_VALUE' && res.field === 'note') return `메모는 ${NOTE_MAX}자까지, < > 없이 적어 주세요.`;
  if (e === 'BAD_WORD') return res.word ? `쓸 수 없는 낱말이 들어 있어요: ${res.word}` : '쓸 수 없는 낱말이 들어 있어요. 다른 말로 바꿔 주세요.';
  return {
    NETWORK: '원본 서버에 연결할 수 없어요. 인터넷 연결을 확인하고 잠시 뒤에 다시 보내 주세요.',
    BAD_RESPONSE: '원본 서버의 답을 읽지 못했어요. 잠시 뒤에 다시 보내 주세요.',
    DISABLED: '요청 기능이 꺼져 있어요.',
    TOO_LARGE: '보낼 내용이 너무 길어요. 단어나 메모를 줄여 주세요.',
    NOT_FOUND: '원본 서버가 아직 단어 요청을 받지 않아요. 나중에 다시 보내 주세요.',
    BAD_JSON: '요청 모양이 잘못됐어요. 화면을 새로고침한 뒤 다시 보내 주세요.',
  }[e] || '요청을 보내지 못했어요. 잠시 뒤에 다시 보내 주세요.';
}

// 학기 배정 고치기 실패 문구
function planErrorText(res) {
  const e = res && res.error;
  if (e === 'BAD_CODE') return '원본 관리자만 고칠 수 있어요.';
  if (e === 'TOO_MANY') {
    return res.scope === 'ip' ? '너무 자주 고쳤어요. 1분 뒤에 다시 해 주세요.' : '교사 코드가 여러 번 틀려 잠시 잠겼어요. 2분 뒤에 다시 해 주세요.';
  }
  if (e === 'BAD_VALUE') {
    if (res.field === 'ko') return `뜻은 ${PLAN_KO_MAX}자까지, < > 없이 적어 주세요.`;
    if (res.field === 'set') return '학기를 다시 골라 주세요.';
    return '이 단어는 고칠 수 없어요.';
  }
  if (e === 'NOT_FOUND') return '원본 서버가 아직 학기 배정 고치기를 몰라요. 새 server.js로 다시 배포해 주세요.';
  if (e === 'NETWORK') return '원본 서버에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 해 주세요.';
  return ADMIN_ERRORS[e] || '저장하지 못했어요. 잠시 뒤에 다시 해 주세요.';
}

// 지금 배정(기본값 + 고친 값)을 data/word-plan-2022.js 모양 글자로. head: 원래 파일의 머리 주석
function planFileText(rows, head) {
  const body = rows.filter((r) => r.plan).map((r) => `  ${JSON.stringify(r.word)}: [${JSON.stringify(r.plan)}, ${JSON.stringify(r.koPlan)}]`).join(',\n');
  return `${head}window.WORD_PLAN_2022 = {\n${body}\n};\n`;
}

const shortDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(iso || ''));
  return m ? `${Number(m[2])}/${Number(m[3])} ${m[4]}:${m[5]}` : '';
};

export function mount(root, d, ctx) {
  const $ = (sel) => root.querySelector(sel);
  const offs = [];
  const on = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    offs.push(() => el.removeEventListener(type, fn, opts));
  };
  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
    timers.add(t);
    return t;
  };
  let alive = true;
  const cleanup = () => {
    alive = false;
    timers.forEach(clearTimeout);
    offs.forEach((off) => off());
  };

  if (!d || !d.ok) {
    on($('[data-action="retry"]'), 'click', () => ctx.reload());
    return cleanup;
  }

  const rows = d.rows;
  const trs = Array.from($('#w-body').rows);
  const outItems = Array.from(root.querySelectorAll('#w-out [data-o]'));
  const requested = d.requested; // Set (이 기기에서 요청한 단어)
  const picked = new Set();      // 고른 줄 번호(i)
  const st = { tab: d.tab, sem: d.sem, q: '' };
  // 교육과정 철자(소문자) → 줄, 게임에 있는 영어(소문자)
  const byVariant = new Map();
  rows.forEach((r) => r.variants.forEach((v) => { if (!byVariant.has(v)) byVariant.set(v, r); }));
  const inGame = new Set([...rows.filter((r) => r.sets.length).flatMap((r) => [...r.variants, ...r.forms.map((f) => f.toLowerCase())]), ...d.outside.map((w) => w.en.toLowerCase())]);

  // ---------- 거르기 ----------
  // 학년 탭: 3·4 / 5·6은 게임 학기 + 계획 학기(r.sems) 중 하나라도 그 학년군이면, '그림 단어 아님'은 게임 학기가 없으면.
  // 학기 칩: r.sems에 그 학기가 있으면.
  function inTab(r) {
    if (st.tab === 'b34') return r.b34;
    if (st.tab === 'b56') return r.b56;
    if (st.tab === 'none') return r.sets.length === 0;
    return true;
  }
  function rowVisible(r) {
    if (!inTab(r)) return false;
    if (st.sem && !r.sems.includes(st.sem)) return false;
    return !st.q || r.text.includes(st.q);
  }
  function outVisible(w) {
    if (st.tab === 'none') return false;
    if (st.tab === 'b34' && w.band !== '34') return false;
    if (st.tab === 'b56' && w.band !== '56') return false;
    if (st.sem && w.set !== st.sem) return false;
    return !st.q || w.text.includes(st.q);
  }

  // 학년군별 "권장 300 / 배정 n" (n = 게임 학기 + 계획 학기로 그 학년군에 든 표제어 수)
  function updateBands() {
    BANDS.forEach((b) => {
      const n = rows.filter((r) => (b.id === '34' ? r.b34 : r.b56)).length;
      const over = n - BAND_MAX;
      $(`#w-band-${b.id}`).textContent = String(n);
      $(`#w-band-${b.id}-over`).textContent = over > 0 ? `권장보다 ${over}개 많아요` : '';
      root.querySelector(`.wband__item[data-band="${b.id}"]`).classList.toggle('is-over', over > 0);
    });
    const fixedN = rows.filter((r) => r.fixed).length;
    $('#w-fix-count').textContent = fixedN ? ` 원본 관리자가 고친 배정 ${fixedN}개가 들어 있어요(고침 표시).` : '';
  }

  // 학기 칩: 지금 학년 탭에 맞는 칩만 보이고, 칩마다 그 탭 안의 단어 수 (찾기와는 따로)
  function updateSemChips() {
    const band = (TABS.find((t) => t.id === st.tab) || {}).band || '';
    const counts = { all: 0 };
    rows.forEach((r) => {
      if (!inTab(r)) return;
      counts.all += 1;
      r.sems.forEach((x) => { counts[x] = (counts[x] || 0) + 1; });
    });
    root.querySelectorAll('#w-sems [data-sem]').forEach((b) => {
      const x = b.dataset.sem;
      if (x) b.hidden = Boolean(band) && bandOf(x) !== band;
      b.setAttribute('aria-pressed', x === st.sem ? 'true' : 'false');
      const n = b.querySelector('.wsem__n');
      if (n) n.textContent = ` ${counts[x || 'all'] || 0}`;
    });
  }

  function applyFilter() {
    let shown = 0;
    const letters = new Set();
    rows.forEach((r, i) => {
      const vis = rowVisible(r);
      if (trs[i].hidden === vis) trs[i].hidden = !vis;
      if (vis) { shown += 1; letters.add(r.letter); }
    });
    root.querySelectorAll('.waz__b').forEach((b) => { b.disabled = !letters.has(b.dataset.letter); });
    updateSemChips();
    const tab = TABS.find((t) => t.id === st.tab);
    $('#w-count').textContent = `${tab ? tab.label : '전체'}${st.sem ? ` · ${st.sem}` : ''}${st.q ? ` · "${st.q}" 찾기` : ''} · ${shown}개 보임`;
    $('#w-empty').hidden = shown > 0;
    let outShown = 0;
    d.outside.forEach((w, i) => {
      const vis = outVisible(w);
      if (outItems[i]) outItems[i].hidden = !vis;
      if (vis) outShown += 1;
    });
    $('#w-out-count').textContent = d.outside.length ? `${outShown}개${outShown !== d.outside.length ? ` / 전체 ${d.outside.length}개` : ''}` : '0개';
    $('#w-out-empty').hidden = outShown > 0;
  }

  on($('#w-tabs'), 'click', (event) => {
    const b = event.target.closest('[data-tab]');
    if (!b) return;
    st.tab = b.dataset.tab;
    saveTab(st.tab);
    const band = (TABS.find((t) => t.id === st.tab) || {}).band;
    if (band && st.sem && bandOf(st.sem) !== band) { st.sem = ''; saveSem(''); } // 다른 학년군 학기는 풀기
    root.querySelectorAll('#w-tabs [data-tab]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    applyFilter();
  });

  on($('#w-sems'), 'click', (event) => {
    const b = event.target.closest('[data-sem]');
    if (!b) return;
    st.sem = b.dataset.sem;
    saveSem(st.sem);
    applyFilter();
  });

  let searchTimer = 0;
  on($('#w-q'), 'input', (event) => {
    clearTimeout(searchTimer);
    timers.delete(searchTimer);
    const value = event.target.value;
    searchTimer = later(() => {
      st.q = String(value).trim().toLowerCase();
      applyFilter();
    }, SEARCH_DELAY_MS);
  });

  // A~Z: 그 글자로 시작하는 첫 줄(지금 보이는 줄 가운데)로
  on($('.waz'), 'click', (event) => {
    const b = event.target.closest('[data-letter]');
    if (!b || b.disabled) return;
    const i = rows.findIndex((r, k) => r.letter === b.dataset.letter && !trs[k].hidden);
    if (i < 0) return;
    const tr = trs[i];
    tr.scrollIntoView({ block: 'start', behavior: 'auto' }); // 799줄이라 부드럽게 넘기면 너무 오래 걸린다(바로 이동)
    const cell = tr.querySelector('.wt-en');
    if (cell) {
      cell.setAttribute('tabindex', '-1');
      cell.focus({ preventScroll: true });
    }
    tr.classList.add('is-jump');
    later(() => tr.classList.remove('is-jump'), 1600);
  });

  // ---------- 받은 요청 보기 (원본 관리자) ----------
  const admin = $('#w-admin');
  let adminLoaded = false;
  let adminSeq = 0;
  async function loadAdmin() {
    const body = $('#w-admin-body');
    const seq = ++adminSeq;
    body.innerHTML = String(html`<p class="wempty"><span class="spin is-on" aria-hidden="true"></span> 받은 요청을 불러오는 중이에요…</p>`);
    let res;
    try {
      res = await reqApi.listRequests();
    } catch (err) {
      res = { ok: false, error: (err && err.code) || 'NETWORK' };
    }
    if (!alive || seq !== adminSeq) return;
    if (res && res.error === 'BAD_CODE') {
      body.innerHTML = String(html`<p class="wempty" data-state="denied">원본 관리자만 볼 수 있어요.</p>`);
      return;
    }
    if (!res || !res.ok) {
      body.innerHTML = String(html`<p class="wnote wnote--warn" data-state="error">${icon('i-alert')}<span>${ADMIN_ERRORS[res && res.error] || '받은 요청을 불러오지 못했어요. 잠시 뒤에 다시 해 주세요.'}</span><button class="btn btn--sm" type="button" data-action="admin-reload">${icon('i-refresh')}<span>다시 시도</span></button></p>`);
      return;
    }
    adminLoaded = true;
    const list = Array.isArray(res.words) ? res.words : [];
    const toolbar = html`<div class="wadmin__top"><p class="words__count">단어 ${list.length}개 · 요청 ${Number(res.total) || 0}줄 (시트 <b>요청</b> 탭)</p><button class="btn btn--sm" type="button" data-action="admin-reload">${icon('i-refresh')}<span>새로고침</span></button></div>`;
    if (!list.length) {
      body.innerHTML = String(html`${toolbar}<p class="wempty">아직 받은 요청이 없어요.</p>`);
      return;
    }
    body.innerHTML = String(html`${toolbar}<div class="wadmin__wrap"><table class="wadmin__tbl">
      <caption class="sr-only">받은 단어 요청 (많이 요청한 순)</caption>
      <thead><tr><th scope="col">단어</th><th scope="col">교육과정</th><th scope="col">게임</th><th scope="col">요청 수</th><th scope="col">학교 수</th><th scope="col">마지막 요청</th><th scope="col">처리</th></tr></thead>
      <tbody>${list.map((w) => {
        const word = String(w.word || '');
        const row = byVariant.get(word);
        const gameSets = row && row.sets.length ? row.sets.join(', ') : (inGame.has(word) ? (d.outside.filter((o) => o.en.toLowerCase() === word).map((o) => o.set).join(', ') || '있음') : '');
        const notes = Array.isArray(w.notes) ? w.notes.filter((x) => typeof x === 'string') : [];
        return html`<tr>
          <td><span lang="en" class="wadmin__en">${word}</span>${notes.length ? html`<small class="wadmin__note">메모: ${notes.join(' · ')}</small>` : ''}</td>
          <td>${row ? html`<span class="wtag wtag--ok">권장</span>${row.plan ? html` <small class="wadmin__plan">계획 ${row.plan}</small>` : ''}` : html`<span class="wtag">밖</span>`}</td>
          <td>${gameSets || '-'}</td>
          <td class="num">${Number(w.count) || 0}</td>
          <td class="num">${Number(w.sites) || 0}</td>
          <td>${shortDate(w.last)}</td>
          <td>${w.done ? html`<span class="wtag${w.done === '반영' ? ' wtag--ok' : ''}">${w.done}</span>` : ''}</td>
        </tr>`;
      })}</tbody></table></div>`);
  }
  if (admin) {
    on(admin, 'toggle', () => { if (admin.open && !adminLoaded) loadAdmin(); });
    on(admin, 'click', (event) => { if (event.target.closest('[data-action="admin-reload"]')) loadAdmin(); });
  }

  // ---------- 학기 배정 고치기 (원본 관리자) ----------
  const dlg = $('#w-edit');
  if (dlg && typeof dlg.showModal === 'function') {
    const editForm = $('#w-edit-form');
    const koIn = $('#w-edit-ko');
    const saveBtn = $('#w-edit-save');
    const resetBtn = $('#w-edit-reset');
    const closeBtn = $('#w-edit-close');
    const editMsg = $('#w-edit-msg');
    const radios = Array.from(root.querySelectorAll('input[name="w-edit-sem"]'));
    let editI = -1;
    let editBusy = false;

    const setEditMsg = (text, kind) => {
      editMsg.textContent = text || '';
      editMsg.className = `wedit__msg${kind ? ` is-${kind}` : ''}`;
    };
    const setBusy = (on) => {
      editBusy = on;
      saveBtn.setAttribute('aria-busy', on ? 'true' : 'false');
      [saveBtn, closeBtn, ...radios].forEach((x) => { x.disabled = on; });
      resetBtn.disabled = on || !(editI >= 0 && rows[editI].fixed);
      koIn.readOnly = on;
    };

    function openEdit(i) {
      const r = rows[i];
      if (!r) return;
      editI = i;
      $('#w-edit-word').textContent = r.head;
      $('#w-edit-info').textContent = `기본 배정: ${r.planDef || '없음'}${r.koDef ? ` · ${r.koDef}` : ''}${r.fixed ? ` → 고친 값: ${r.fixSet}${r.fixKo ? ` · ${r.fixKo}` : ''}` : ''}`;
      const game = $('#w-edit-game');
      game.hidden = !r.sets.length;
      game.textContent = r.sets.length
        ? `게임에는 ${r.sets.join(', ')} 학기에 있어요${r.forms.length ? `(${r.forms.join(', ')})` : ''}. 게임 학기는 memory/words.js를 고쳐야 바뀌어요. 여기서는 계획 학기·뜻만 고쳐요.`
        : '';
      radios.forEach((x) => { x.checked = x.value === r.plan; });
      koIn.value = r.fixKo;
      koIn.placeholder = r.koDef || '뜻';
      koIn.removeAttribute('aria-invalid');
      $('#w-edit-ko-hint').textContent = r.koDef ? `(비우면 기본 뜻 "${r.koDef}")` : `(${PLAN_KO_MAX}자까지)`;
      setEditMsg('');
      setBusy(false);
      if (!dlg.open) dlg.showModal();
      (radios.find((x) => x.checked) || radios[0]).focus();
    }

    function closeEdit() {
      if (dlg.open) dlg.close();
    }
    // 닫으면 그 줄의 고치기 단추로 돌아간다 (저장하면 칸을 새로 그리므로 다시 찾는다)
    on(dlg, 'close', () => {
      const i = editI;
      editI = -1;
      const btn = i >= 0 ? trs[i].querySelector('.wset-btn') : null;
      if (btn && !trs[i].hidden) btn.focus({ preventScroll: true });
    });
    on(dlg, 'cancel', (event) => { if (editBusy) event.preventDefault(); }); // Esc: 저장 중에는 닫지 않음
    on(dlg, 'click', (event) => { if (event.target === dlg && !editBusy) closeEdit(); }); // 바깥(어두운 곳) 누르면 닫기
    on(closeBtn, 'click', () => { if (!editBusy) closeEdit(); });

    on($('#w-body'), 'click', (event) => {
      const b = event.target.closest('[data-edit]');
      if (b) openEdit(Number(b.dataset.edit));
    });

    // 한 줄의 배정을 바꾸고 그 줄·숫자·거르기만 다시 그린다
    function applyRowPlan(r, fix) {
      setPlan(r, r.def, fix);
      const tr = trs[r.i];
      tr.querySelector('.wt-set').innerHTML = String(setCell(r, true));
      tr.querySelector('.wt-ko').innerHTML = String(koCell(r));
      updateBands();
      applyFilter();
    }

    on(editForm, 'submit', async (event) => {
      event.preventDefault();
      if (editBusy || editI < 0) return;
      const r = rows[editI];
      const checked = radios.find((x) => x.checked);
      const set = checked ? checked.value : '';
      const ko = String(koIn.value || '').trim().replace(/\s+/g, ' ');
      koIn.removeAttribute('aria-invalid');
      if (!PLAN_SET_RE.test(set)) { setEditMsg('학기를 하나 골라 주세요.', 'bad'); return; }
      if (ko.length > PLAN_KO_MAX || hasBadChars(ko)) {
        koIn.setAttribute('aria-invalid', 'true');
        setEditMsg(`뜻은 ${PLAN_KO_MAX}자까지, < > 없이 적어 주세요.`, 'bad');
        koIn.focus();
        return;
      }
      if (r.fixed ? (set === r.fixSet && ko === r.fixKo) : (set === r.planDef && !ko)) { setEditMsg('바뀐 것이 없어요.', 'busy'); return; }
      setBusy(true);
      setEditMsg('저장하는 중이에요…', 'busy');
      let res;
      try {
        res = await reqApi.savePlan({ word: r.word, set, ko });
      } catch (err) {
        res = { ok: false, error: (err && err.code) || 'NETWORK' };
      }
      if (!alive) return;
      setBusy(false);
      if (!res || !res.ok) {
        setEditMsg(planErrorText(res), 'bad');
        if (res && res.field === 'ko') koIn.setAttribute('aria-invalid', 'true');
        return;
      }
      const savedSet = PLAN_SET_RE.test(String(res.set)) ? String(res.set) : set;
      const savedKo = typeof res.ko === 'string' ? res.ko : ko;
      applyRowPlan(r, [savedSet, savedKo]);
      closeEdit();
      ctx.toast(`${r.head} 배정을 고쳤어요: ${savedSet}${savedKo ? ` · ${savedKo}` : ''}`);
    });

    on(resetBtn, 'click', async () => {
      if (editBusy || editI < 0) return;
      const r = rows[editI];
      if (!r.fixed) return;
      setBusy(true);
      setEditMsg('기본값으로 되돌리는 중이에요…', 'busy');
      let res;
      try {
        res = await reqApi.resetPlan(r.word);
      } catch (err) {
        res = { ok: false, error: (err && err.code) || 'NETWORK' };
      }
      if (!alive) return;
      setBusy(false);
      if (!res || !res.ok) { setEditMsg(planErrorText(res), 'bad'); return; }
      applyRowPlan(r, null);
      closeEdit();
      ctx.toast(`${r.head} 배정을 기본값${r.plan ? `(${r.plan})` : ''}으로 되돌렸어요.`);
    });
  }

  // 배정 내려받기: 지금 배정(기본값 + 고친 값)을 data/word-plan-2022.js 모양으로 → 저장소 기본값 갱신용
  on($('#w-plan-dl'), 'click', async () => {
    if (!d.planFile || !d.remote.ok) return; // 고친 값을 못 불러왔으면 내려받지 않는다(고친 값이 빠진 파일이 되지 않게)
    let head = '';
    try {
      const res = await fetch('data/word-plan-2022.js', { cache: 'no-store' });
      const text = res.ok ? await res.text() : '';
      const k = text.indexOf('window.WORD_PLAN_2022');
      if (k > 0) head = text.slice(0, k);
    } catch { /* 아래 짧은 머리 주석 */ }
    if (!alive) return;
    if (!head) head = '// 교육과정 권장 단어 799개의 학기 배정(계획)과 한국어 뜻 — 추정 배정(계획)이며 교육과정이 정한 것이 아님.\n';
    const blob = new Blob([planFileText(rows, head)], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'word-plan-2022.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    const fixedN = rows.filter((r) => r.fixed).length;
    ctx.toast(`word-plan-2022.js를 내려받았어요(고친 값 ${fixedN}개 반영). 저장소 data 폴더의 파일과 바꿔 주세요.`);
  });

  // ---------- 요청 보내기 ----------
  const form = $('#w-req');
  if (form) {
    const msg = $('#w-req-msg');
    const extra = $('#w-req-extra');
    const note = $('#w-req-note');
    const send = $('#w-req-send');
    const more = $('#w-req-more');
    const fields = $('#w-req-fields');

    const setMsg = (text, kind) => {
      msg.textContent = text || '';
      msg.className = `wreq__msg${kind ? ` is-${kind}` : ''}`;
    };

    function renderPicked() {
      const words = [...picked].sort((a, b) => a - b).map((i) => rows[i].word);
      $('#w-req-n').textContent = String(words.length);
      $('#w-req-list').textContent = words.join(', ');
      $('#w-req-clear').hidden = words.length === 0;
    }

    function markRequested(list) {
      reqApi.addRequested(list);
      list.forEach((w) => requested.add(w));
      rows.forEach((r, i) => {
        if (r.sets.length || !requested.has(r.word)) return;
        picked.delete(i);
        const cell = trs[i].querySelector('.wt-pick');
        if (cell && !cell.querySelector('.wtag--done')) cell.innerHTML = String(pickCell(r, true, requested));
        trs[i].classList.remove('is-picked');
      });
      renderPicked();
    }

    on($('#w-body'), 'change', (event) => {
      const box = event.target.closest('input[type="checkbox"]');
      if (!box) return;
      const i = Number(box.value);
      if (!rows[i]) return;
      if (box.checked) picked.add(i); else picked.delete(i);
      trs[i].classList.toggle('is-picked', box.checked);
      renderPicked();
      if (msg.classList.contains('is-ok')) setMsg('');
    });

    on($('#w-req-clear'), 'click', () => {
      picked.forEach((i) => {
        const box = trs[i].querySelector('input[type="checkbox"]');
        if (box) box.checked = false;
        trs[i].classList.remove('is-picked');
      });
      picked.clear();
      renderPicked();
    });

    // 좁은 화면에서는 직접 적기·메모 칸을 접어 둔다 (넓은 화면에서는 늘 보임)
    function setFieldsOpen(open) {
      more.setAttribute('aria-expanded', open ? 'true' : 'false');
      fields.classList.toggle('is-open', open);
    }
    on(more, 'click', () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      setFieldsOpen(open);
      if (open) extra.focus();
    });

    // 보낼 단어 모으기 → { words } | { error }
    function collect() {
      const chosen = [...picked].sort((a, b) => a - b).map((i) => rows[i].word);
      const typed = String(extra.value || '').split(/[,，、;\n]+/).map(cleanWord).filter(Boolean);
      const bad = typed.filter((w) => !WORD_RE.test(w));
      if (bad.length) return { error: `잘못된 단어가 있어요: ${bad.slice(0, 3).join(', ')} — 영어 소문자로 24자까지(띄어쓰기·하이픈·' 가능) 적어 주세요.`, field: extra };
      const banned = typed.filter(isBannedWord);
      if (banned.length) return { error: `쓸 수 없는 낱말이 들어 있어요: ${banned.slice(0, 3).join(', ')}`, field: extra };
      const already = typed.filter((w) => inGame.has(w));
      if (already.length) return { error: `이미 게임에 있는 단어예요: ${already.slice(0, 3).join(', ')} — 빼고 다시 보내 주세요.`, field: extra };
      const fresh = typed.filter((w) => !requested.has(w));
      const skipped = typed.length - fresh.length;
      const words = [...new Set([...chosen, ...fresh])];
      if (!words.length) {
        return { error: skipped ? '적은 단어는 이 기기에서 이미 요청했어요.' : '요청할 단어를 표에서 고르거나 직접 적어 주세요.', field: typed.length ? extra : null };
      }
      if (words.length > MAX_WORDS) return { error: `한 번에 ${MAX_WORDS}개까지 보낼 수 있어요. 지금 ${words.length}개예요.`, field: null };
      const noteText = String(note.value || '').trim();
      if (noteText.length > NOTE_MAX || hasBadChars(noteText)) return { error: `메모는 ${NOTE_MAX}자까지, < > 없이 적어 주세요.`, field: note };
      return { words, note: noteText, skipped };
    }

    let sending = false;
    on(form, 'submit', async (event) => {
      event.preventDefault();
      if (sending) return;
      extra.removeAttribute('aria-invalid');
      note.removeAttribute('aria-invalid');
      const job = collect();
      if (job.error) {
        setMsg(job.error, 'bad');
        if (job.field) {
          job.field.setAttribute('aria-invalid', 'true');
          setFieldsOpen(true);
          job.field.focus();
        }
        return;
      }
      sending = true;
      send.setAttribute('aria-busy', 'true');
      send.disabled = true;
      setMsg(`${job.words.length}개 보내는 중이에요…`, 'busy');
      let res;
      try {
        res = await reqApi.send({ words: job.words, note: job.note });
      } catch (err) {
        res = { ok: false, error: (err && err.code) || 'NETWORK' };
      }
      if (!alive) return;
      sending = false;
      send.removeAttribute('aria-busy');
      send.disabled = false;
      if (!res || !res.ok) {
        setMsg(sendErrorText(res), 'bad');
        if (res && res.field === 'note') { note.setAttribute('aria-invalid', 'true'); setFieldsOpen(true); }
        return;
      }
      const done = [...(Array.isArray(res.saved) ? res.saved : []), ...(Array.isArray(res.duplicate) ? res.duplicate : [])]
        .filter((w) => typeof w === 'string');
      markRequested([...new Set([...job.words, ...done])]);
      extra.value = '';
      note.value = '';
      setMsg(DONE_TEXT, 'ok');
      ctx.toast('단어 요청을 보냈어요.');
    });

    renderPicked();
  }

  updateBands();
  applyFilter();
  return cleanup;
}
