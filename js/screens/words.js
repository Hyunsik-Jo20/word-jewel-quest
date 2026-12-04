// 우리 반 단어 — #/words (교사만, spec-teacher-words 11.3 · 4장 · 5장)
// - 학기마다 기본 단어(memory/words.js)를 보여 주고, 선생님이 더한 단어(기록 서버 → 구글 시트 '단어' 탭)를 고치기·숨기기·지우기 한다.
// - 그림은 이 브라우저에서 200×200으로 줄여(js/lib/image-shrink.js) 글자(data URL)로 보낸다. 격자 그림 나누기로 한 장에서 여러 칸을 잘라 쓴다.
// - 기본 단어·학기 목록: window.FunEngWords(공통 단어 한 겹)가 있으면 그것을, 없으면 이 화면에서만 memory/words.js·listen/images.js를 불러 쓴다.
// - 체험 모드·사이트 잠금이면 기본 단어만 보여 준다. 서버가 단어 API를 모르면(옛 server.js) 다시 배포하라고 알린다.
// - 화면에 넣는 글자는 모두 html`` 태그 함수로 이스케이프한다.
import { html } from '../lib/html.js';
import { icon, logo, backButton, winBar } from '../ui/parts.js';
import { words as wordApi } from '../services/index.js';
import {
  SET_RE, EN_RE, KO_MAX, SOURCE_MAX, SOURCE_KINDS, cleanEn, isOneEmoji, hasBadChars, hasBanned, homophonesOf,
  sourceText, parseSource,
} from '../services/sheet/words.js';
import {
  RULES, checkFile, loadImage, shrinkImage, splitGrid, pngBlob, formatBytes,
} from '../lib/image-shrink.js';

const SET_KEY = 'funeng.words.set';
const GUIDE_HREF = 'server/aistudio/%EC%84%A4%EC%A0%95_%EC%95%88%EB%82%B4.md'; // server/aistudio/설정_안내.md
const LAYER_WAIT_MS = 3000;

const FILE_ERRORS = {
  EMPTY: '그림 파일이 비어 있어요.',
  SVG: 'svg 그림은 쓸 수 없어요. png·jpg·webp·gif를 골라 주세요.',
  HEIC: 'heic 사진은 쓸 수 없어요. jpg로 바꾸거나 다른 그림을 골라 주세요.',
  TYPE: 'png·jpg·webp·gif 그림만 쓸 수 있어요.',
  TOO_BIG: '사진이 너무 커요. 10MB보다 작은 그림을 골라 주세요.',
  DECODE: '그림을 열지 못했어요. 다른 그림을 골라 주세요.',
  TOO_COMPLEX: '그림이 너무 복잡해요. 다른 그림을 골라 주세요.',
};

const FIELD_ERRORS = {
  set: '학기를 골라 주세요.',
  en: '영어는 소문자 2~12자로 적어 주세요(띄어쓰기·하이픈 없이).',
  ko: `뜻은 ${KO_MAX}자까지 적어 주세요. < > 기호는 쓸 수 없어요.`,
  emoji: '그림이나 이모지 중 하나는 꼭 넣어 주세요. 이모지는 하나만 넣어요.',
  image: '그림을 골라 주세요.',
  source: `그림 출처를 ${SOURCE_MAX}자까지 적어 주세요.`,
  status: '보임·숨김 값이 잘못됐어요.',
  id: '이 단어를 찾지 못했어요.',
  word: '단어 값이 잘못됐어요.',
};

function serverErrorText(res) {
  const e = res && res.error;
  if (e === 'BAD_VALUE') return FIELD_ERRORS[res.field] || '값이 잘못됐어요. 다시 확인해 주세요.';
  if (e === 'FULL') {
    return res.scope === 'set'
      ? `이 학기에는 새 단어를 ${res.max}개까지 더할 수 있어요.`
      : `사이트 전체에 ${res.max}줄까지 넣을 수 있어요. 안 쓰는 단어를 지워 주세요.`;
  }
  return {
    BAD_CODE: '교사 코드가 바뀌었어요. 다시 로그인해 주세요.',
    TOO_MANY: '요청이 너무 많아요. 1~2분 뒤에 다시 해 주세요.',
    DUPLICATE: '이미 추가한 영어 단어예요. 같은 단어는 한 번만 넣을 수 있어요.',
    BAD_IMAGE: '그림을 읽지 못했어요. 다른 그림을 골라 주세요.',
    BAD_WORD: '쓸 수 없는 낱말이 들어 있어요. 다른 말로 바꿔 주세요.',
    NO_WORD: '이 단어가 시트에서 지워졌어요. 목록을 새로 불러올게요.',
    TOO_LARGE: '그림이 너무 커요. 다른 그림을 골라 주세요.',
    NETWORK: '기록 서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.',
    BAD_RESPONSE: '기록 서버의 답을 읽지 못했어요.',
    NOT_FOUND: '기록 서버가 단어 추가를 아직 몰라요. 새 server.js로 다시 배포해 주세요.',
    NOT_CONFIGURED: '기록 서버의 비밀값(SHEET_ID 등)이 아직 설정되지 않았어요.',
    SHEET_ERROR: '기록 서버가 구글 시트를 열지 못했어요. 시트 공유 설정을 확인해 주세요.',
  }[e] || '저장하지 못했어요. 잠시 뒤에 다시 해 주세요.';
}

const setLabel = (key) => {
  const m = /^(\d)-(\d)$/.exec(key);
  return m ? `${m[1]}학년 ${m[2]}학기` : key;
};
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const nextFrame = () => new Promise((r) => { setTimeout(r, 16); }); // '나누는 중' 글자가 먼저 그려지게

// ---- 기본 단어 ----

const scriptJobs = new Map();
function loadScript(src) {
  if (!scriptJobs.has(src)) {
    scriptJobs.set(src, new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    }));
  }
  return scriptJobs.get(src);
}

// → { sets:['3-1',…], bySet:{ '3-1':[{ en, ko, emoji, hasImage }] }, index: Map(en → { set, en, ko, emoji, hasImage }), from }
async function loadBuiltin() {
  const layer = window.FunEngWords;
  let sets = [];
  const bySet = {};
  let from = 'words.js';
  if (layer && typeof layer.sets === 'function' && typeof layer.list === 'function') {
    from = 'layer';
    try {
      if (typeof layer.ready === 'function') await Promise.race([layer.ready(), sleep(LAYER_WAIT_MS)]);
    } catch { /* 기본 단어만 쓴다 */ }
    const images = Array.isArray(window.LISTEN_IMAGES) ? new Set(window.LISTEN_IMAGES) : null;
    try {
      sets = (layer.sets() || []).map((s) => (s && typeof s === 'object' ? s.key : s)).filter((k) => SET_RE.test(String(k)));
      for (const key of sets) {
        bySet[key] = (layer.list(key) || [])
          .filter((w) => w && (!w.origin || w.origin === 'builtin') && EN_RE.test(String(w.en)))
          .map((w) => ({
            en: w.en, ko: String(w.ko ?? ''), emoji: String(w.emoji ?? ''),
            hasImage: images ? images.has(w.en) : Boolean(typeof layer.hasImage === 'function' && layer.hasImage(w.en)),
          }));
      }
    } catch {
      sets = [];
    }
  }
  if (!sets.length) {
    from = 'words.js';
    await Promise.all([
      window.WORDS ? true : loadScript('memory/words.js'),
      Array.isArray(window.LISTEN_IMAGES) ? true : loadScript('listen/images.js'),
    ]);
    const all = window.WORDS && typeof window.WORDS === 'object' ? window.WORDS : {};
    const images = new Set(Array.isArray(window.LISTEN_IMAGES) ? window.LISTEN_IMAGES : []);
    sets = Object.keys(all).filter((k) => SET_RE.test(k)).sort();
    for (const key of sets) {
      bySet[key] = (Array.isArray(all[key]) ? all[key] : [])
        .filter((w) => Array.isArray(w) && EN_RE.test(String(w[0])))
        .map((w) => ({ en: w[0], ko: String(w[1] ?? ''), emoji: String(w[2] ?? ''), hasImage: images.has(w[0]) }));
    }
  }
  const index = new Map();
  for (const key of sets) for (const w of bySet[key]) if (!index.has(w.en)) index.set(w.en, { ...w, set: key });
  return { sets, bySet, index, from };
}

function readSavedSet() {
  try { return window.sessionStorage.getItem(SET_KEY) || ''; } catch { return ''; }
}
function saveSet(key) {
  try { window.sessionStorage.setItem(SET_KEY, key); } catch { /* 기억하지 않음 */ }
}

export const title = () => '우리 반 단어';

export async function load() {
  const base = await loadBuiltin();
  const saved = readSavedSet();
  return {
    base,
    mode: wordApi.mode(),
    set: base.sets.includes(saved) ? saved : (base.sets[0] || ''),
    requestUrl: wordApi.requestUrl(),
  };
}

// ---- 조각 ----

const setOptions = (sets, current) => sets.map((k) => html`<option value="${k}"${k === current ? html` selected` : ''}>${setLabel(k)} (${k})</option>`);
const kindOptions = () => html`<option value="">출처를 골라 주세요</option>${SOURCE_KINDS.map((k) => html`<option value="${k.id}">${k.help}</option>`)}`;

function thumb(word, alt = '') {
  if (word.image) return html`<span class="wthumb"><img src="${word.image}" alt="${alt}"></span>`;
  return html`<span class="wthumb wthumb--emoji" aria-hidden="true">${word.emoji || '?'}</span>`;
}
function baseThumb(w) {
  if (w.hasImage) {
    return html`<span class="wthumb"><img src="memory/images/${w.en}.png" alt="" loading="lazy" data-fallback="${w.emoji || '?'}"></span>`;
  }
  return html`<span class="wthumb wthumb--emoji" aria-hidden="true">${w.emoji || '?'}</span>`;
}

const RULES_BOX = html`
      <details class="wrules">
        <summary>넣어도 되는 그림 · 안 되는 그림</summary>
        <div class="wrules__body">
          <p><b>넣어도 돼요</b></p>
          <ul>
            <li>선생님이 직접 그리거나 찍은 그림</li>
            <li>사용 허락(라이선스)이 분명한 무료 그림 — 출처와 라이선스를 적어요</li>
            <li>이용 약관이 허락하는 AI 생성 그림 — 도구 이름을 출처에 적어요</li>
          </ul>
          <p><b>안 돼요</b></p>
          <ul>
            <li>검색해서 나온 그림을 그대로 쓴 것</li>
            <li>만화·게임 캐릭터</li>
            <li>사람 얼굴이 나온 사진(학생 포함), 이름·학교 표지가 보이는 사진</li>
            <li>무섭거나 어린이에게 맞지 않는 그림</li>
          </ul>
          <p class="wrules__note">더한 그림은 서버 주소를 아는 누구나 볼 수 있어요(사실상 공개). 사람 얼굴은 꼭 빼 주세요.</p>
        </div>
      </details>`;

function sourceFields(prefix) {
  return html`
        <div class="wf-row">
          <div class="field"><label for="${prefix}-src-kind">그림 출처</label><select class="input wselect" id="${prefix}-src-kind">${kindOptions()}</select></div>
          <div class="field"><label for="${prefix}-src-text">자세히 <small>(도구 이름, 사이트 주소·라이선스)</small></label><input class="input" id="${prefix}-src-text" maxlength="${SOURCE_MAX}" autocomplete="off" placeholder="예: ChatGPT"></div>
        </div>
        <label class="wcheck"><input type="checkbox" id="${prefix}-ok1"><span>제가 만들었거나 수업에 써도 된다는 허락이 있는 그림입니다.</span></label>
        <label class="wcheck"><input type="checkbox" id="${prefix}-ok2"><span>사람 얼굴·학생 정보가 없고, 학생에게 보여도 괜찮은 그림입니다.</span></label>`;
}

function formDialog(d) {
  return html`
  <dialog class="wdlg" id="w-form" aria-labelledby="wf-title">
    <div class="wdlg__bar"><h2 class="wdlg__title" id="wf-title">단어 추가</h2><button type="button" class="btn btn--sm btn--icon" data-close aria-label="닫기">${icon('i-x')}</button></div>
    <form class="wdlg__body" id="wf" novalidate>
      <div class="alert" id="wf-alert" role="alert">${icon('i-alert')}<span class="alert__text"></span></div>
      <p class="wnote wnote--info" id="wf-mode-note" hidden></p>
      <div class="wf-row">
        <div class="field"><label for="wf-set">학기</label><select class="input wselect" id="wf-set">${setOptions(d.base.sets, d.set)}</select></div>
        <div class="field">
          <label for="wf-en">영어 단어</label>
          <input class="input" id="wf-en" lang="en" maxlength="12" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="wf-en-help">
          <p class="wf-help" id="wf-en-help">영어 소문자 2~12자. 띄어쓰기·하이픈 없이.</p>
        </div>
      </div>
      <button type="button" class="btn btn--sm wf-speak" id="wf-speak">${icon('i-speaker')}<span>발음 들어 보기</span></button>
      <div class="wf-row" id="wf-meaning">
        <div class="field"><label for="wf-ko">뜻</label><input class="input" id="wf-ko" maxlength="${KO_MAX}" autocomplete="off"><p class="wf-help">한글 ${KO_MAX}자까지</p></div>
        <div class="field"><label for="wf-emoji">이모지 <small>(그림이 없으면 꼭)</small></label><input class="input" id="wf-emoji" maxlength="16" autocomplete="off"><p class="wf-help">윈도우 Win + . (마침표) · 맥 Ctrl + Cmd + Space</p></div>
      </div>
      <ul class="wwarn" id="wf-warn" aria-live="polite"></ul>
      <fieldset class="wf-pic">
        <legend>그림 <small id="wf-pic-opt">(선택)</small></legend>
        <div class="wf-pic__row">
          <div class="wprev" id="wf-prev"></div>
          <div class="wf-pic__side">
            <label class="btn btn--sm wfile">${icon('i-plus')}<span>그림 고르기</span><input type="file" id="wf-file" class="sr-only" accept="image/png,image/jpeg,image/webp,image/gif"></label>
            <button type="button" class="btn btn--sm" id="wf-noimg" hidden>${icon('i-x')}<span>그림 빼기</span></button>
            <p class="wf-help" id="wf-size" aria-live="polite">png·jpg·webp·gif, 10MB까지. ${RULES.size}×${RULES.size}으로 줄여 저장해요.</p>
          </div>
        </div>
        <div class="wf-src" id="wf-src" hidden>${sourceFields('wf')}</div>
      </fieldset>
      ${RULES_BOX}
      <div class="wdlg__actions">
        <button type="button" class="btn" data-close>취소</button>
        <button class="btn btn--primary" type="submit" id="wf-save"><span class="spin" aria-hidden="true"></span><span class="btn__text">저장</span></button>
      </div>
    </form>
  </dialog>`;
}

function gridDialog(d) {
  const noImage = [];
  for (const key of d.base.sets) for (const w of d.base.bySet[key]) if (!w.hasImage) noImage.push({ ...w, set: key });
  return html`
  <dialog class="wdlg wdlg--wide" id="w-grid" aria-labelledby="wg-title">
    <div class="wdlg__bar"><h2 class="wdlg__title" id="wg-title">격자 그림 나누기</h2><button type="button" class="btn btn--sm btn--icon" data-close aria-label="닫기">${icon('i-x')}</button></div>
    <form class="wdlg__body" id="wg" novalidate>
      <p class="wf-help wg-lead">ChatGPT 등으로 한 장에 여러 그림(기본 3열×2행, 가로 1536×1024)을 만든 뒤 칸마다 잘라 써요. 흰 여백 줄을 찾아 나누고, 칸마다 흰 여백을 다듬어 ${RULES.size}×${RULES.size} 흰 바탕에 놓아요. 순서는 왼쪽 위부터 가로로 1, 2, 3…</p>
      <div class="alert" id="wg-alert" role="alert">${icon('i-alert')}<span class="alert__text"></span></div>
      <div class="wf-row">
        <div class="field">
          <span class="wlabel" id="wg-grid-l">격자 (열×행)</span>
          <div class="chips" role="group" aria-labelledby="wg-grid-l">${RULES.grids.map(([c, r], i) => html`<button type="button" class="fchip" data-grid="${c}x${r}" aria-pressed="${i === 0 ? 'true' : 'false'}">${c}×${r}${i === 0 ? ' (기본)' : ''}</button>`)}</div>
        </div>
        <div class="field"><label for="wg-set">학기 <small>(새 단어가 들어갈 곳)</small></label><select class="input wselect" id="wg-set">${setOptions(d.base.sets, d.set)}</select></div>
      </div>
      <label class="btn btn--sm wfile">${icon('i-plus')}<span>그림 한 장 고르기</span><input type="file" id="wg-file" class="sr-only" accept="image/png,image/jpeg,image/webp,image/gif"></label>
      <p class="wf-help" id="wg-info" aria-live="polite">png·jpg·webp·gif, 10MB까지.</p>
      <div class="gcells" id="wg-cells"></div>
      <datalist id="wg-basic">${noImage.map((w) => html`<option value="${w.en}">${w.set} ${w.ko} (그림 없는 기본 단어)</option>`)}</datalist>
      <div class="wf-src" id="wg-src" hidden>
        <p class="wf-help">출처와 확인은 한 번만 넣으면 모든 칸에 같이 적용돼요.</p>
        ${sourceFields('wg')}
      </div>
      <p class="wg-progress" id="wg-progress" aria-live="polite"></p>
      <div class="wdlg__actions">
        <button type="button" class="btn" data-close>닫기</button>
        <button class="btn btn--primary" type="submit" id="wg-save"><span class="spin" aria-hidden="true"></span><span class="btn__text">모두 저장</span></button>
      </div>
    </form>
  </dialog>`;
}

export function view(d) {
  return html`
<div class="screen" data-screen="words">
  <header class="subbar">
    ${backButton({ href: '#/dashboard', text: '대시보드' })}
    ${logo({ teacher: true, hideEnglishOnSmall: true })}
  </header>

  <main class="words" id="main" tabindex="-1">
    <div class="words__head">
      <div>
        <h1 class="h-lg" tabindex="-1">우리 반 단어</h1>
        <p class="words__lead">학기마다 단어와 그림을 더해요. 더한 단어는 우리 학교 기록 서버의 구글 시트(<b>단어</b> 탭)에 저장돼요.</p>
      </div>
      <div class="words__tools">
        <button class="btn btn--sm" type="button" data-action="grid">${icon('i-plus')}<span>격자 그림 나누기</span></button>
        <button class="btn btn--sm btn--cobalt" type="button" data-action="add" disabled>${icon('i-plus')}<span>단어 추가</span></button>
      </div>
    </div>

    <div id="w-status"></div>

    ${d.base.sets.length ? html`
    <div class="words__sets">
      <span class="wlabel" id="w-sets-l">학기</span>
      <div class="chips" role="group" aria-labelledby="w-sets-l" id="w-sets">${d.base.sets.map((k) => html`<button type="button" class="fchip" data-set="${k}" aria-pressed="${k === d.set ? 'true' : 'false'}">${k}</button>`)}</div>
    </div>` : html`<p class="wnote wnote--warn" role="alert">${icon('i-alert')}<span>기본 단어 파일(memory/words.js)을 불러오지 못했어요. 화면을 새로고침해 주세요.</span></p>`}

    <div class="words__grid">
      <section class="win" aria-labelledby="w-extra-h">
        ${winBar('MY-WORDS.EXE')}
        <div class="win__body words__box">
          <div class="sec-head"><h2 class="sec-title" id="w-extra-h">추가한 단어</h2><p class="words__count" id="w-count" aria-live="polite"></p></div>
          <div id="w-extra"></div>
        </div>
      </section>
      <section class="win" aria-labelledby="w-base-h">
        ${winBar('BASIC.EXE')}
        <div class="win__body words__box">
          <div class="sec-head"><h2 class="sec-title" id="w-base-h">기본 단어</h2><p class="words__count" id="w-base-count"></p></div>
          <p class="words__hint">기본 단어는 고칠 수 없어요. 그림이 없는 단어에는 그림만 더할 수 있어요.</p>
          <div id="w-base"></div>
        </div>
      </section>
    </div>

    <aside class="words__foot" aria-labelledby="w-foot-h">
      <h2 class="mini-h" id="w-foot-h">알아 두기</h2>
      <ul class="words__notes">
        <li>영어 단어는 사이트 전체에서 한 번만 넣을 수 있어요. 기본 단어와 같은 영어는 새 단어로 들어가지 않고, 그림이 없는 기본 단어에 그림만 더해져요.</li>
        <li>소리가 같은 단어(son–sun, flour–flower)는 같은 학기에 넣지 마세요. 듣고 쓰기에서 답을 알 수 없어요.</li>
        <li>학생에게는 "이상한 그림이 보이면 선생님께 말해요"라고 알려 주세요. 숨기기를 누르면 바로 학생 화면에서 빠져요.</li>
      </ul>
      ${RULES_BOX}
      ${d.requestUrl ? html`<p class="words__request"><span>모든 학교와 나누고 싶다면:</span> <a class="btn btn--sm" href="${d.requestUrl}" target="_blank" rel="noopener noreferrer" data-request>${icon('i-arrow')}<span>원본에 단어 제안하기</span></a></p>` : ''}
    </aside>
  </main>
  ${formDialog(d)}
  ${gridDialog(d)}
</div>`;
}

// ---- 동작 ----

export function mount(root, d, ctx) {
  const { auth } = ctx.services;
  const $ = (sel) => root.querySelector(sel);
  const offs = [];
  const on = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    offs.push(() => el.removeEventListener(type, fn, opts));
  };
  let alive = true;
  let listSeq = 0;

  const base = d.base;
  // server: 'demo' | 'locked' | 'loading' | 'ok' | 'old' | 'offline' | 'badcode' | 'toomany' | 'error'
  const st = { set: d.set, server: d.mode === 'server' ? 'loading' : d.mode, error: '', extra: [], all: [], max: 200, perSet: 30, listLoading: false, checked: false };
  const canEdit = () => st.server === 'ok';

  // ---------- 그리기 ----------
  function renderStatus() {
    const box = $('#w-status');
    let note = '';
    if (st.server === 'demo') {
      note = html`<p class="wnote wnote--warn" data-state="demo">${icon('i-alert')}<span><b>체험 모드예요.</b> 기록 서버를 연결하면 단어를 더할 수 있어요. 지금은 기본 단어만 보여요. (격자 그림 나누기의 PNG 내려받기는 쓸 수 있어요)</span></p>`;
    } else if (st.server === 'locked') {
      note = html`<p class="wnote wnote--warn" data-state="locked">${icon('i-alert')}<span><b>체험 모드예요.</b> 이 사이트 주소가 config.js의 RECORD_SITE와 달라서 기록 서버를 쓰지 않아요. 기록 서버를 연결하면 단어를 더할 수 있어요. 고치는 방법은 SHARE.md를 보세요.</span></p>`;
    } else if (st.server === 'loading') {
      note = html`<p class="wnote" data-state="loading"><span class="spin is-on" aria-hidden="true"></span><span>기록 서버에서 추가 단어를 불러오는 중이에요…</span></p>`;
    } else if (st.server === 'old') {
      note = html`<p class="wnote wnote--warn" data-state="old">${icon('i-alert')}<span><b>기록 서버를 새 server.js로 다시 배포해 주세요.</b> 지금 서버는 단어 추가를 몰라요. 방법: <a href="${GUIDE_HREF}" target="_blank" rel="noopener">server/aistudio/설정_안내.md</a>의 "단어 추가를 쓰려면 다시 배포하기". 다시 배포하기 전에도 게임은 지금처럼 동작해요.</span></p>`;
    } else if (st.server === 'offline') {
      note = html`<p class="wnote wnote--warn" data-state="offline">${icon('i-alert')}<span>기록 서버에 연결할 수 없어요. 인터넷 연결과 config.js의 서버 주소를 확인해 주세요.</span><button class="btn btn--sm" type="button" data-action="retry">${icon('i-refresh')}<span>다시 시도</span></button></p>`;
    } else if (st.server === 'badcode') {
      note = html`<p class="wnote wnote--warn" data-state="badcode">${icon('i-alert')}<span>교사 코드가 바뀌었어요. 다시 로그인해 주세요.</span><button class="btn btn--sm" type="button" data-action="relogin">${icon('i-key')}<span>다시 로그인</span></button></p>`;
    } else if (st.server === 'toomany' || st.server === 'error') {
      note = html`<p class="wnote wnote--warn" data-state="${st.server}">${icon('i-alert')}<span>${serverErrorText({ error: st.error })}</span><button class="btn btn--sm" type="button" data-action="retry">${icon('i-refresh')}<span>다시 시도</span></button></p>`;
    } else if (st.server === 'ok') {
      note = html`<p class="wnote wnote--info" data-state="ok">${icon('i-check')}<span>저장하면 시트 '단어' 탭에 바로 들어가요. 게임 4종에 나오는 것은 <b>게임 연결 업데이트 뒤</b>부터예요.</span></p>`;
    }
    box.innerHTML = String(note);
    const add = $('[data-action="add"]');
    if (add) add.disabled = !canEdit();
  }

  function renderTabs() {
    root.querySelectorAll('#w-sets [data-set]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.set === st.set ? 'true' : 'false'));
  }

  const extraOf = (en) => st.all.find((w) => w.en === en);

  function extraWarn(w) {
    const b = base.index.get(w.en);
    if (w.ko && b) return `기본 단어(${b.set})에 같은 단어가 생겼어요. 새 단어로는 쓰이지 않아요. 숨기거나 지워도 돼요.`;
    if (!w.ko && b && b.hasImage) return '기본 단어에 이미 그림이 있어서 이 그림은 쓰이지 않아요.';
    if (!w.ko && !b) return '기본 단어에 없는 단어예요. 뜻을 넣어 새 단어로 고쳐 주세요.';
    return '';
  }

  function renderExtra() {
    const box = $('#w-extra');
    const count = $('#w-count');
    if (!st.set) { box.innerHTML = ''; count.textContent = ''; return; }
    if (st.server !== 'ok') {
      count.textContent = '';
      const msg = st.server === 'loading' ? '불러오는 중이에요…' : '기록 서버를 연결하면 여기에 더한 단어가 보여요.';
      box.innerHTML = String(html`<p class="wempty">${msg}</p>`);
      return;
    }
    const newWords = st.all.filter((w) => w.set === st.set && w.ko).length;
    count.textContent = `새 단어 ${newWords}/${st.perSet} · 사이트 전체 ${st.all.length}/${st.max}줄`;
    if (st.listLoading) { box.innerHTML = String(html`<p class="wempty">불러오는 중이에요…</p>`); return; }
    if (!st.extra.length) {
      box.innerHTML = String(html`<p class="wempty">${setLabel(st.set)}에 더한 단어가 아직 없어요. <b>단어 추가</b>나 <b>격자 그림 나누기</b>로 더해 보세요.</p>`);
      return;
    }
    box.innerHTML = String(html`<ul class="wlist">${st.extra.map((w) => {
      const hidden = w.status === '숨김';
      const warn = extraWarn(w);
      return html`<li class="witem${hidden ? ' is-hidden' : ''}" data-id="${w.id}">
        ${thumb(w, `${w.en} 그림`)}
        <div class="witem__text">
          <p class="witem__en"><span lang="en">${w.en}</span>${hidden ? html`<span class="wtag wtag--hide">숨김</span>` : html`<span class="wtag wtag--show">보임</span>`}${w.ko ? '' : html`<span class="wtag">그림만</span>`}</p>
          <p class="witem__ko">${w.ko || '(기본 단어에 그림만 더하기)'}${w.emoji ? html` <span aria-hidden="true">${w.emoji}</span>` : ''}</p>
          ${w.source ? html`<p class="witem__src">그림 출처: ${w.source}</p>` : ''}
          ${warn ? html`<p class="witem__warn">${icon('i-alert')}<span>${warn}</span></p>` : ''}
        </div>
        <div class="witem__acts">
          <button type="button" class="btn btn--sm btn--icon" data-speak="${w.en}" aria-label="${w.en} 발음 듣기">${icon('i-speaker')}</button>
          <button type="button" class="btn btn--sm" data-act="edit" data-id="${w.id}">고치기</button>
          <button type="button" class="btn btn--sm" data-act="toggle" data-id="${w.id}">${hidden ? '보이기' : '숨기기'}</button>
          <button type="button" class="btn btn--sm" data-act="delete" data-id="${w.id}">지우기</button>
        </div>
      </li>`;
    })}</ul>`);
  }

  function renderBase() {
    const box = $('#w-base');
    const list = base.bySet[st.set] || [];
    $('#w-base-count').textContent = list.length ? `${list.length}개 · 그림 ${list.filter((w) => w.hasImage).length}개` : '';
    box.innerHTML = String(html`<ul class="wlist wlist--base">${list.map((w) => {
      const extra = extraOf(w.en);
      const tag = w.hasImage ? html`<span class="wtag wtag--ok">그림 있음</span>`
        : extra && extra.img ? html`<span class="wtag wtag--show">더한 그림 있음</span>` : html`<span class="wtag">그림 없음</span>`;
      // 그림 없는 기본 단어에 더한 그림이 이 학기 목록에 있으면 그 그림을 작게 보여 준다
      const added = !w.hasImage && st.extra.find((x) => x.en === w.en && x.image);
      return html`<li class="witem witem--base">
        ${added ? thumb(added) : baseThumb(w)}
        <div class="witem__text"><p class="witem__en"><span lang="en">${w.en}</span>${tag}</p><p class="witem__ko">${w.ko}</p></div>
        <div class="witem__acts">
          <button type="button" class="btn btn--sm btn--icon" data-speak="${w.en}" aria-label="${w.en} 발음 듣기">${icon('i-speaker')}</button>
          ${!w.hasImage && !extra ? html`<button type="button" class="btn btn--sm" data-act="addimg" data-en="${w.en}"${canEdit() ? '' : html` disabled`}>${icon('i-plus')}<span>그림 더하기</span></button>` : ''}
        </div>
      </li>`;
    })}</ul>`);
  }

  function renderAll() {
    renderStatus();
    renderTabs();
    renderExtra();
    renderBase();
  }

  // ---------- 불러오기 ----------
  async function loadList() {
    const seq = ++listSeq;
    const res = await wordApi.list(st.set);
    if (!alive || seq !== listSeq) return false;
    if (!res.ok) {
      st.error = res.error || 'UNKNOWN';
      st.server = res.error === 'NOT_FOUND' ? 'old' : res.error === 'BAD_CODE' ? 'badcode' : res.error === 'TOO_MANY' ? 'toomany' : 'error';
      return true;
    }
    st.extra = Array.isArray(res.words) ? res.words : [];
    st.all = Array.isArray(res.all) ? res.all : [];
    st.max = Number(res.max) || st.max;
    st.perSet = Number(res.perSet) || st.perSet;
    st.server = 'ok';
    return true;
  }

  async function refresh() {
    if (d.mode !== 'server') { renderAll(); return; }
    if (st.server !== 'ok') { st.server = 'loading'; renderAll(); }
    st.listLoading = true;
    renderExtra();
    try {
      if (!st.checked) {
        const f = await wordApi.features();
        if (!alive) return;
        if (!f.words) { st.server = 'old'; st.listLoading = false; renderAll(); return; }
        st.checked = true;
      }
      const done = await loadList();
      if (!done) return;
    } catch (err) {
      if (!alive) return;
      st.server = 'offline';
    }
    st.listLoading = false;
    renderAll();
  }

  // ---------- 단어 검사 (화면 미리 알림. 최종 검사는 서버) ----------
  // → { errors:[글], warns:[글], builtin }
  function inspect(en, set, selfId, mode) {
    const out = { errors: [], warns: [], builtin: null };
    if (!en) return out;
    if (!EN_RE.test(en)) { out.errors.push(FIELD_ERRORS.en); return out; }
    if (hasBanned(en)) out.errors.push('쓸 수 없는 낱말이에요.');
    const b = base.index.get(en);
    out.builtin = b || null;
    const dup = st.all.find((w) => w.en === en && w.id !== selfId);
    if (dup) out.errors.push(`이미 추가한 단어예요(${dup.set}). 같은 영어 단어는 한 번만 넣을 수 있어요.`);
    if (b && mode !== 'image') {
      out.warns.push(b.hasImage
        ? `기본 단어(${b.set} ${b.ko})에 이미 있고 그림도 있어요. 새 단어로는 들어가지 않아요.`
        : `기본 단어(${b.set} ${b.ko})에 이미 있어요. 새 단어로는 들어가지 않고 그림만 쓰여요. 기본 단어 목록의 "그림 더하기"를 쓰면 편해요.`);
    }
    const inSet = new Set([...(base.bySet[set] || []).map((w) => w.en), ...st.all.filter((w) => w.set === set && w.id !== selfId).map((w) => w.en)]);
    const same = homophonesOf(en).filter((h) => inSet.has(h));
    if (same.length) out.warns.push(`소리가 같은 단어(${[en, ...same].join('–')})가 같은 학기에 있어요. 듣고 쓰기에서 답을 알 수 없으니 다른 학기에 넣어 주세요.`);
    return out;
  }

  // ---------- 그림 고르기 ----------
  async function pickImage(file) {
    const bad = checkFile(file);
    if (bad) throw new Error(FILE_ERRORS[bad]);
    let loaded;
    try {
      loaded = await loadImage(file);
    } catch {
      throw new Error(FILE_ERRORS.DECODE);
    }
    try {
      const out = shrinkImage(loaded.source);
      if (out.error) throw new Error(FILE_ERRORS.TOO_COMPLEX);
      return { ...out, original: file.size };
    } finally {
      loaded.close();
    }
  }

  const describe = (r) => `${r.original ? `원본 ${formatBytes(r.original)} → ` : ''}${formatBytes(r.bytes)} (${r.mime === 'image/webp' ? 'WebP' : 'JPEG'}, ${r.size}×${r.size})`;

  function showDialog(dlg) {
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }
  function closeDialog(dlg) {
    if (typeof dlg.close === 'function') { if (dlg.open) dlg.close(); } else dlg.removeAttribute('open');
  }

  function setAlert(id, message) {
    const box = $(id);
    if (!box) return;
    box.querySelector('.alert__text').textContent = message || '';
    box.classList.toggle('is-on', Boolean(message));
  }

  // ---------- 단어 추가·고치기 창 ----------
  const fdlg = $('#w-form');
  const f = {
    form: $('#wf'), set: $('#wf-set'), en: $('#wf-en'), ko: $('#wf-ko'), emoji: $('#wf-emoji'), file: $('#wf-file'),
    prev: $('#wf-prev'), size: $('#wf-size'), noimg: $('#wf-noimg'), src: $('#wf-src'), kind: $('#wf-src-kind'),
    detail: $('#wf-src-text'), ok1: $('#wf-ok1'), ok2: $('#wf-ok2'), warn: $('#wf-warn'), save: $('#wf-save'),
    note: $('#wf-mode-note'), meaning: $('#wf-meaning'), title: $('#wf-title'), picOpt: $('#wf-pic-opt'),
  };
  // fs.image: undefined(그대로) | ''(그림 지움) | data URL(새 그림)
  let fs = { mode: 'new', id: '', image: undefined, orig: '', busy: false, picking: false };

  const formImage = () => (fs.image === undefined ? fs.orig : fs.image);

  function renderFormImage(info) {
    const img = formImage();
    f.prev.innerHTML = String(img ? html`<img src="${img}" alt="고른 그림 미리 보기">` : html`<span class="wprev__empty" aria-hidden="true">${f.emoji.value.trim() || '그림'}</span>`);
    f.noimg.hidden = !img;
    f.src.hidden = !img;
    if (info) f.size.textContent = info;
    else if (!img) f.size.textContent = `png·jpg·webp·gif, 10MB까지. ${RULES.size}×${RULES.size}으로 줄여 저장해요.`;
    else if (fs.image === undefined) f.size.textContent = '저장된 그림이에요.';
  }

  function renderFormWarn() {
    const en = cleanEn(f.en.value);
    const r = inspect(en, f.set.value, fs.id, fs.mode);
    f.warn.innerHTML = String(html`${r.errors.map((t) => html`<li class="wwarn__err">${icon('i-x')}<span>${t}</span></li>`)}${r.warns.map((t) => html`<li>${icon('i-alert')}<span>${t}</span></li>`)}`);
    f.en.setAttribute('aria-invalid', en && !EN_RE.test(en) ? 'true' : 'false');
    return r;
  }

  function openForm(opts) {
    if (!canEdit()) return;
    fs = { mode: opts.mode, id: opts.word ? opts.word.id : '', image: undefined, orig: opts.word ? opts.word.image || '' : '', busy: false, picking: false };
    const w = opts.word || {};
    f.title.textContent = opts.mode === 'edit' ? '단어 고치기' : opts.mode === 'image' ? '기본 단어에 그림 더하기' : '단어 추가';
    f.set.value = opts.set || w.set || st.set;
    f.en.value = opts.en || w.en || '';
    f.ko.value = w.ko || '';
    f.emoji.value = w.emoji || '';
    const src = parseSource(w.source || '');
    f.kind.value = src.kind;
    f.detail.value = src.detail;
    f.ok1.checked = false;
    f.ok2.checked = false;
    f.file.value = '';
    const imageOnly = opts.mode === 'image' || (opts.mode === 'edit' && !w.ko);
    fs.imageOnly = imageOnly;
    f.meaning.hidden = imageOnly;
    f.en.readOnly = imageOnly;
    f.set.disabled = imageOnly;
    f.picOpt.textContent = imageOnly ? '(필수)' : '(선택)';
    f.note.hidden = !imageOnly;
    f.note.textContent = imageOnly ? `기본 단어 ${f.en.value}(${f.set.value})에 그림만 더해요. 뜻·이모지는 기본 단어 것을 그대로 써요.` : '';
    setAlert('#wf-alert', '');
    renderFormImage();
    renderFormWarn();
    showDialog(fdlg);
    (imageOnly ? f.file : f.en).focus();
  }

  async function submitForm(event) {
    event.preventDefault();
    if (fs.busy || fs.picking) return;
    setAlert('#wf-alert', '');
    const en = cleanEn(f.en.value);
    f.en.value = en;
    const set = f.set.value;
    const ko = fs.imageOnly ? '' : f.ko.value.trim();
    const emoji = fs.imageOnly ? '' : f.emoji.value.trim();
    const image = formImage();
    const source = image ? sourceText(f.kind.value, f.detail.value) : '';
    const fail = (msg, el) => { setAlert('#wf-alert', msg); if (el) el.focus(); };
    if (!SET_RE.test(set)) return fail(FIELD_ERRORS.set, f.set);
    if (!EN_RE.test(en)) return fail(FIELD_ERRORS.en, f.en);
    const r = renderFormWarn();
    if (r.errors.length) return fail(r.errors[0], f.en);
    if (!fs.imageOnly) {
      if (!ko) return fail('뜻을 적어 주세요.', f.ko);
      if (ko.length > KO_MAX || hasBadChars(ko)) return fail(FIELD_ERRORS.ko, f.ko);
      if (!isOneEmoji(emoji)) return fail('이모지는 하나만 넣어 주세요(글자 없이).', f.emoji);
      if (!image && !emoji) return fail('그림이나 이모지 중 하나는 꼭 넣어 주세요.', f.emoji);
    } else if (!image) {
      return fail('그림을 골라 주세요.', f.file);
    }
    if (image) {
      if (!f.kind.value) return fail('그림 출처를 골라 주세요.', f.kind);
      if (!source) return fail('그림 출처를 자세히 적어 주세요.', f.detail);
      if (source.length > SOURCE_MAX || hasBadChars(source)) return fail(FIELD_ERRORS.source, f.detail);
      if (fs.image && (!f.ok1.checked || !f.ok2.checked)) return fail('그림 확인 두 칸에 모두 표시해 주세요.', f.ok1.checked ? f.ok2 : f.ok1);
    }
    if (hasBanned(en, [ko, source])) return fail('쓸 수 없는 낱말이 들어 있어요. 다른 말로 바꿔 주세요.', f.ko);

    const word = fs.mode === 'edit'
      ? { id: fs.id, set, en, ko, emoji, source, ...(fs.image === undefined ? {} : { image: fs.image }) }
      : { set, en, ko, emoji, image, source, status: '보임' };
    fs.busy = true;
    f.save.setAttribute('aria-busy', 'true');
    let res;
    try {
      res = await wordApi.save(word);
    } catch (err) {
      res = { ok: false, error: (err && err.code) || 'NETWORK' };
    }
    fs.busy = false;
    f.save.removeAttribute('aria-busy');
    if (!alive) return undefined;
    if (!res.ok) {
      fail(serverErrorText(res));
      if (res.error === 'NO_WORD') refresh();
      if (res.error === 'NOT_FOUND') { st.server = 'old'; renderAll(); }
      return undefined;
    }
    closeDialog(fdlg);
    ctx.toast(fs.mode === 'edit' ? `'${en}'을(를) 고쳤어요.` : `'${en}'을(를) 저장했어요.`);
    if (res.word && res.word.set && res.word.set !== st.set && !fs.imageOnly) {
      st.set = res.word.set;
      saveSet(st.set);
    }
    refresh();
    return undefined;
  }

  on(f.form, 'submit', submitForm);
  on(f.en, 'input', () => {
    const lower = f.en.value.toLowerCase();
    if (lower !== f.en.value) f.en.value = lower;
    renderFormWarn();
  });
  on(f.set, 'change', renderFormWarn);
  on(f.emoji, 'input', () => { if (!formImage()) renderFormImage(); });
  on($('#wf-speak'), 'click', () => {
    const en = cleanEn(f.en.value);
    if (EN_RE.test(en)) ctx.speak(en);
    else setAlert('#wf-alert', FIELD_ERRORS.en);
  });
  on(f.file, 'change', async () => {
    const file = f.file.files && f.file.files[0];
    if (!file) return;
    fs.picking = true;
    f.size.textContent = '그림을 줄이는 중이에요…';
    setAlert('#wf-alert', '');
    try {
      const out = await pickImage(file);
      if (!alive) return;
      fs.image = out.dataUrl;
      f.ok1.checked = false;
      f.ok2.checked = false;
      renderFormImage(describe(out));
    } catch (err) {
      setAlert('#wf-alert', err.message || FILE_ERRORS.DECODE);
      renderFormImage();
    } finally {
      fs.picking = false;
      f.file.value = '';
    }
  });
  on(f.noimg, 'click', () => {
    fs.image = '';
    renderFormImage('그림을 뺐어요. 저장하면 반영돼요.');
    f.file.focus();
  });

  // ---------- 격자 그림 나누기 창 ----------
  const gdlg = $('#w-grid');
  const g = {
    form: $('#wg'), set: $('#wg-set'), file: $('#wg-file'), info: $('#wg-info'), cells: $('#wg-cells'), src: $('#wg-src'),
    kind: $('#wg-src-kind'), detail: $('#wg-src-text'), ok1: $('#wg-ok1'), ok2: $('#wg-ok2'), save: $('#wg-save'), progress: $('#wg-progress'),
  };
  // gs.cells[i]: splitGrid 칸 + { saved, status, statusKind }
  let gs = { loaded: null, name: '', cols: 3, rows: 2, cells: [], busy: false };

  function cellValues() {
    return gs.cells.map((c, i) => {
      const q = (k) => g.cells.querySelector(`[data-i="${i}"] [data-f="${k}"]`);
      return {
        en: q('en') ? cleanEn(q('en').value) : '',
        ko: q('ko') ? q('ko').value.trim() : '',
        emoji: q('emoji') ? q('emoji').value.trim() : '',
        skip: q('skip') ? q('skip').checked : true,
      };
    });
  }

  function cellNote(i, v) {
    const c = gs.cells[i];
    if (c.saved) return { text: '', bad: false };
    if (c.blank) return { text: '빈 칸이에요. 건너뛰어요.', bad: false };
    if (v.skip || !v.en) return { text: '', bad: false };
    const r = inspect(v.en, g.set.value, '', 'grid');
    const others = cellValues().filter((o, j) => j !== i && !o.skip && o.en === v.en && !gs.cells[j].blank);
    if (others.length) return { text: '다른 칸과 영어 단어가 같아요.', bad: true };
    if (r.errors.length) return { text: r.errors[0], bad: true };
    if (r.builtin) {
      return r.builtin.hasImage
        ? { text: `기본 단어(${r.builtin.set})에 이미 그림이 있어서 이 그림은 쓰이지 않아요.`, bad: false }
        : { text: `기본 단어 ${v.en}(${r.builtin.set})에 그림만 더해요. 뜻·이모지는 비워 둬요.`, bad: false };
    }
    return { text: r.warns[0] || '', bad: false };
  }

  function renderCellNote(i) {
    const el = g.cells.querySelector(`[data-i="${i}"] [data-f="note"]`);
    if (!el) return;
    const v = cellValues()[i];
    const n = cellNote(i, v);
    el.textContent = n.text;
    el.classList.toggle('is-bad', n.bad);
    const b = v.en ? base.index.get(v.en) : null;
    ['ko', 'emoji'].forEach((k) => {
      const input = g.cells.querySelector(`[data-i="${i}"] [data-f="${k}"]`);
      if (input) input.disabled = Boolean(b) || v.skip || gs.cells[i].saved;
    });
  }

  function renderCells(keep) {
    if (!gs.cells.length) { g.cells.innerHTML = ''; g.src.hidden = true; return; }
    g.cells.innerHTML = String(html`${gs.cells.map((c, i) => {
      const k = keep && keep[i] ? keep[i] : { en: '', ko: '', emoji: '' }; // 다시 나누면 적은 글은 칸 번호대로 남긴다
      const dis = c.saved ? html` disabled` : '';
      return html`<div class="gcell${c.blank ? ' is-blank' : ''}${c.saved ? ' is-saved' : ''}" data-i="${i}">
        <div class="gcell__top"><b class="gcell__n">${c.index}</b><span class="gcell__size">${c.blank ? '빈 칸' : c.error ? '너무 복잡' : `${formatBytes(c.bytes)} · ${c.mime === 'image/webp' ? 'WebP' : 'JPEG'}`}</span></div>
        <div class="wprev wprev--cell">${c.dataUrl ? html`<img src="${c.dataUrl}" alt="${c.index}번 칸 그림 미리 보기">` : html`<span class="wprev__empty">${c.blank ? '빈 칸' : '그림이 너무 복잡해요'}</span>`}</div>
        <label class="wcheck wcheck--sm"><input type="checkbox" data-f="skip"${c.blank || c.error ? html` checked` : ''}${c.blank || c.error || c.saved ? html` disabled` : ''}><span>건너뛰기</span></label>
        <div class="field field--sm"><label for="wg-en-${i}">${c.index}번 영어</label><input class="input" id="wg-en-${i}" data-f="en" lang="en" list="wg-basic" maxlength="12" autocomplete="off" autocapitalize="none" spellcheck="false" value="${k.en}"${dis}></div>
        <div class="gcell__pair">
          <div class="field field--sm"><label for="wg-ko-${i}">뜻</label><input class="input" id="wg-ko-${i}" data-f="ko" maxlength="${KO_MAX}" autocomplete="off" value="${k.ko}"${dis}></div>
          <div class="field field--sm"><label for="wg-emoji-${i}">이모지</label><input class="input" id="wg-emoji-${i}" data-f="emoji" maxlength="16" autocomplete="off" value="${k.emoji}"${dis}></div>
        </div>
        <p class="gcell__note" data-f="note"></p>
        <div class="gcell__acts">
          <button type="button" class="btn btn--sm btn--icon" data-cell="speak" aria-label="${c.index}번 칸 영어 발음 듣기">${icon('i-speaker')}</button>
          <button type="button" class="btn btn--sm" data-cell="png"${c.render ? '' : html` disabled`}>${icon('i-download')}<span>PNG</span></button>
        </div>
        <p class="gcell__status${c.statusKind ? ` is-${c.statusKind}` : ''}" data-f="status" role="status">${c.status || ''}</p>
      </div>`;
    })}`);
    gs.cells.forEach((_, i) => renderCellNote(i));
    g.src.hidden = false;
  }

  async function doSplit() {
    if (!gs.loaded) return;
    const keep = gs.cells.length ? cellValues() : null;
    g.info.textContent = '칸을 나누는 중이에요…';
    await nextFrame();
    let out;
    try {
      out = splitGrid(gs.loaded.source, gs.cols, gs.rows);
    } catch {
      setAlert('#wg-alert', FILE_ERRORS.DECODE);
      return;
    }
    if (!alive) return;
    gs.cells = out.cells.map((c) => ({ ...c, saved: false, status: '', statusKind: '' }));
    const found = [...out.cuts.foundX, ...out.cuts.foundY];
    const foundAll = found.length && found.every(Boolean);
    const foundNone = !found.some(Boolean);
    const blanks = gs.cells.filter((c) => c.blank).length;
    g.info.textContent = `${gs.name} · ${gs.loaded.width}×${gs.loaded.height} → ${gs.cols}×${gs.rows} 격자, 칸 ${gs.cells.length}개`
      + `${foundAll ? ' (흰 여백 줄로 나눔)' : foundNone ? ' (흰 여백 줄을 못 찾아 똑같이 나눔)' : ' (일부는 흰 여백 줄, 일부는 똑같이 나눔)'}`
      + `${blanks ? ` · 빈 칸 ${blanks}개` : ''}`;
    renderCells(keep);
  }

  function openGrid() {
    g.set.value = st.set || g.set.value;
    g.save.disabled = !canEdit();
    g.progress.textContent = canEdit() ? '' : '체험 모드라 저장할 수 없어요. 칸마다 PNG로 내려받을 수는 있어요.';
    showDialog(gdlg);
    g.file.focus();
  }

  on(g.file, 'change', async () => {
    const file = g.file.files && g.file.files[0];
    g.file.value = '';
    if (!file) return;
    setAlert('#wg-alert', '');
    const bad = checkFile(file);
    if (bad) { setAlert('#wg-alert', FILE_ERRORS[bad]); return; }
    g.info.textContent = '그림을 여는 중이에요…';
    let loaded;
    try {
      loaded = await loadImage(file);
    } catch {
      setAlert('#wg-alert', FILE_ERRORS.DECODE);
      g.info.textContent = '';
      return;
    }
    if (!alive) { loaded.close(); return; }
    if (gs.loaded) gs.loaded.close();
    gs.loaded = loaded;
    gs.name = file.name || '그림';
    gs.cells = [];
    g.progress.textContent = '';
    await doSplit();
  });

  on(g.form, 'click', (event) => {
    const chip = event.target.closest('[data-grid]');
    if (chip && !gs.busy) {
      const [c, r] = chip.dataset.grid.split('x').map(Number);
      gs.cols = c;
      gs.rows = r;
      g.form.querySelectorAll('[data-grid]').forEach((b) => b.setAttribute('aria-pressed', b === chip ? 'true' : 'false'));
      if (gs.loaded) doSplit();
      return;
    }
    const act = event.target.closest('[data-cell]');
    if (!act) return;
    const i = Number(act.closest('[data-i]').dataset.i);
    const v = cellValues()[i];
    if (act.dataset.cell === 'speak') {
      if (EN_RE.test(v.en)) ctx.speak(v.en);
      else ctx.toast('영어 단어를 먼저 적어 주세요.');
      return;
    }
    if (act.dataset.cell === 'png') downloadPng(i, v.en);
  });
  on(g.cells, 'input', (event) => {
    const cell = event.target.closest('[data-i]');
    if (!cell) return;
    if (event.target.dataset.f === 'en') {
      const lower = event.target.value.toLowerCase();
      if (lower !== event.target.value) event.target.value = lower;
    }
    gs.cells.forEach((_, i) => renderCellNote(i)); // 같은 영어 칸 표시가 함께 바뀐다
  });
  on(g.cells, 'change', (event) => {
    if (event.target.dataset.f === 'skip') renderCellNote(Number(event.target.closest('[data-i]').dataset.i));
  });
  on(g.set, 'change', () => gs.cells.forEach((_, i) => renderCellNote(i)));

  async function downloadPng(i, en) {
    const c = gs.cells[i];
    if (!c || !c.render) return;
    try {
      const out = await pngBlob(c.render);
      const name = `${EN_RE.test(en) ? en : `cell-${c.index}`}.png`;
      const url = URL.createObjectURL(out.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      ctx.toast(out.over
        ? `${name} (${formatBytes(out.bytes)}) — 60KB를 넘어요. 원본 저장소에는 더 단순한 그림이 좋아요.`
        : `${name} (${out.size}×${out.size}, ${formatBytes(out.bytes)})을 내려받았어요.`);
    } catch {
      ctx.toast('PNG를 만들지 못했어요.');
    }
  }

  function setCellStatus(i, text, kind) {
    const c = gs.cells[i];
    c.status = text;
    c.statusKind = kind;
    const el = g.cells.querySelector(`[data-i="${i}"] [data-f="status"]`);
    if (el) {
      el.textContent = text;
      el.className = `gcell__status${kind ? ` is-${kind}` : ''}`;
    }
  }

  async function saveGrid(event) {
    event.preventDefault();
    if (gs.busy || !gs.cells.length) return;
    setAlert('#wg-alert', '');
    if (!canEdit()) { setAlert('#wg-alert', '체험 모드라 저장할 수 없어요. 기록 서버를 연결해 주세요.'); return; }
    const values = cellValues();
    const todo = [];
    let firstBad = -1;
    values.forEach((v, i) => {
      const c = gs.cells[i];
      if (c.blank || c.error || c.saved || v.skip) return;
      const n = cellNote(i, v);
      const b = base.index.get(v.en);
      let err = '';
      if (!EN_RE.test(v.en)) err = FIELD_ERRORS.en;
      else if (n.bad) err = n.text;
      else if (!b && !v.ko) err = '뜻을 적어 주세요.';
      else if (!b && (v.ko.length > KO_MAX || hasBadChars(v.ko))) err = FIELD_ERRORS.ko;
      else if (!b && !isOneEmoji(v.emoji)) err = '이모지는 하나만 넣어 주세요.';
      else if (hasBanned(v.en, [v.ko])) err = '쓸 수 없는 낱말이 들어 있어요.';
      setCellStatus(i, err, err ? 'bad' : '');
      if (err && firstBad < 0) firstBad = i;
      if (!err) todo.push({ i, v, b });
    });
    if (firstBad >= 0) {
      setAlert('#wg-alert', `${gs.cells[firstBad].index}번 칸을 고쳐 주세요(빨간 글).`);
      const el = g.cells.querySelector(`[data-i="${firstBad}"] [data-f="en"]`);
      if (el) el.focus();
      return;
    }
    if (!todo.length) { setAlert('#wg-alert', '저장할 칸이 없어요. 영어 단어를 적거나 건너뛰기를 풀어 주세요.'); return; }
    const source = sourceText(g.kind.value, g.detail.value);
    if (!g.kind.value) { setAlert('#wg-alert', '그림 출처를 골라 주세요.'); g.kind.focus(); return; }
    if (!source) { setAlert('#wg-alert', '그림 출처를 자세히 적어 주세요.'); g.detail.focus(); return; }
    if (source.length > SOURCE_MAX || hasBadChars(source) || hasBanned('', [source])) { setAlert('#wg-alert', FIELD_ERRORS.source); g.detail.focus(); return; }
    if (!g.ok1.checked || !g.ok2.checked) { setAlert('#wg-alert', '그림 확인 두 칸에 모두 표시해 주세요.'); (g.ok1.checked ? g.ok2 : g.ok1).focus(); return; }

    gs.busy = true;
    g.save.setAttribute('aria-busy', 'true');
    let okCount = 0;
    let failCount = 0;
    for (let n = 0; n < todo.length; n += 1) {
      const { i, v, b } = todo[n];
      g.progress.textContent = `${n + 1}/${todo.length}칸 저장 중이에요…`;
      setCellStatus(i, '저장 중…', 'busy');
      const word = b
        ? { set: b.set, en: v.en, ko: '', emoji: '', image: gs.cells[i].dataUrl, source, status: '보임' }
        : { set: g.set.value, en: v.en, ko: v.ko, emoji: v.emoji, image: gs.cells[i].dataUrl, source, status: '보임' };
      let res;
      try {
        res = await wordApi.save(word);
      } catch (err) {
        res = { ok: false, error: (err && err.code) || 'NETWORK' };
      }
      if (!alive) return;
      if (res.ok) {
        okCount += 1;
        gs.cells[i].saved = true;
        if (res.word) st.all.push({ id: res.word.id, set: res.word.set, en: res.word.en, ko: res.word.ko, status: res.word.status, img: true });
        setCellStatus(i, '저장했어요', 'ok');
        const cell = g.cells.querySelector(`[data-i="${i}"]`);
        if (cell) {
          cell.classList.add('is-saved');
          cell.querySelectorAll('input').forEach((x) => { x.disabled = true; });
        }
      } else {
        failCount += 1;
        setCellStatus(i, serverErrorText(res), 'bad');
        if (res.error === 'BAD_CODE' || res.error === 'NOT_FOUND' || res.error === 'TOO_MANY') break;
      }
    }
    gs.busy = false;
    g.save.removeAttribute('aria-busy');
    g.progress.textContent = `${okCount}칸 저장${failCount ? `, ${failCount}칸 실패(칸 아래 글을 보세요)` : ''}.`;
    if (okCount) refresh();
  }
  on(g.form, 'submit', saveGrid);

  // ---------- 목록 단추 ----------
  async function toggleWord(id) {
    const w = st.extra.find((x) => x.id === id);
    if (!w) return;
    const next = w.status === '숨김' ? '보임' : '숨김';
    let res;
    try {
      res = await wordApi.save({ id, status: next });
    } catch (err) {
      res = { ok: false, error: (err && err.code) || 'NETWORK' };
    }
    if (!alive) return;
    if (!res.ok) { ctx.toast(serverErrorText(res)); if (res.error === 'NO_WORD') refresh(); else renderExtra(); return; } // 실패하면 막아 둔 단추를 다시 쓸 수 있게
    ctx.toast(next === '숨김' ? `'${w.en}'을(를) 숨겼어요. 학생 화면에서 빠져요.` : `'${w.en}'을(를) 다시 보이게 했어요.`);
    refresh();
  }

  async function deleteWord(id) {
    const w = st.extra.find((x) => x.id === id);
    if (!w) return;
    // eslint-disable-next-line no-alert
    if (!window.confirm(`'${w.en}' 단어를 지울까요? 시트 '단어' 탭에서 이 줄이 지워져요.`)) return;
    let res;
    try {
      res = await wordApi.remove(id);
    } catch (err) {
      res = { ok: false, error: (err && err.code) || 'NETWORK' };
    }
    if (!alive) return;
    if (!res.ok) { ctx.toast(serverErrorText(res)); return; }
    ctx.toast(`'${w.en}'을(를) 지웠어요.`);
    refresh();
  }

  on(root, 'click', (event) => {
    const t = event.target instanceof Element ? event.target : null;
    if (!t) return;
    const closeBtn = t.closest('[data-close]');
    if (closeBtn) { const dlg = closeBtn.closest('dialog'); if (dlg) closeDialog(dlg); return; }
    const setBtn = t.closest('#w-sets [data-set]');
    if (setBtn) {
      if (setBtn.dataset.set === st.set) return;
      st.set = setBtn.dataset.set;
      saveSet(st.set);
      st.extra = [];
      renderTabs();
      renderBase();
      if (st.server === 'ok') refresh(); else renderExtra();
      return;
    }
    const action = t.closest('[data-action]');
    if (action) {
      const a = action.dataset.action;
      if (a === 'add') openForm({ mode: 'new', set: st.set });
      else if (a === 'grid') openGrid();
      else if (a === 'retry') { st.server = 'loading'; refresh(); }
      else if (a === 'relogin') {
        auth.signOut().then(() => { if (alive) ctx.navigate('/login/teacher', { replace: true }); });
      }
      return;
    }
    const act = t.closest('[data-act]');
    if (!act || act.disabled) return;
    const id = act.dataset.id;
    if (act.dataset.act === 'edit') {
      const w = st.extra.find((x) => x.id === id);
      if (w) openForm({ mode: 'edit', word: w });
    } else if (act.dataset.act === 'toggle') {
      act.disabled = true;
      toggleWord(id);
    } else if (act.dataset.act === 'delete') {
      deleteWord(id);
    } else if (act.dataset.act === 'addimg') {
      const b = base.index.get(act.dataset.en);
      if (b) openForm({ mode: 'image', en: b.en, set: b.set });
    }
  });

  // 기본 그림 파일이 없으면(404) 이모지로 바꾼다
  on(root, 'error', (event) => {
    const img = event.target;
    if (img && img.tagName === 'IMG' && img.dataset && img.dataset.fallback !== undefined) {
      const span = img.parentElement;
      span.classList.add('wthumb--emoji');
      span.textContent = img.dataset.fallback;
    }
  }, true);

  renderAll();
  refresh();

  return () => {
    alive = false;
    listSeq += 1;
    if (gs.loaded) gs.loaded.close();
    [fdlg, gdlg].forEach((dlg) => { try { closeDialog(dlg); } catch { /* 이미 닫힘 */ } });
    offs.forEach((off) => off());
  };
}
