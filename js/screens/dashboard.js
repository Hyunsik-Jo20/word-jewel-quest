// 교사 대시보드 — #/dashboard (spec 14장)
// 기록 서버(구글 시트)의 기록을 받아 반 차트 + 학생 목록 + 학생 상세로 보여 준다.
// 서버 주소가 없거나 사이트 주소가 RECORD_SITE와 다르면 체험 모드(예시 데이터). 학생은 '4학년 2반 7번'처럼 번호로만 보인다.
import { html } from '../lib/html.js';
import {
  formatRelative, formatDateTime, formatClock, formatMonthDay, formatNumber, toPercentNumber,
} from '../lib/format.js';
import { icon, art, logo, avatar, player, winBar } from '../ui/parts.js';
import { stackedBarChart, scoreLineChart } from '../ui/charts.js';

const FILTER_KEY = 'funeng.dash.filters';
// 기록 서버 주소는 있지만 이 사이트 주소가 config.js의 RECORD_SITE와 달라 체험 모드인지 (js/lib/records.js)
const siteLocked = () => Boolean(window.FunEngRecords?.locked?.());
const PERIODS = [
  { id: 'week', label: '이번 주' },
  { id: '30d', label: '최근 30일' },
  { id: 'all', label: '전체 기간' },
];
const GAME_FILTERS = [
  { id: 'all', label: '모든 게임' },
  { id: 'memory', label: '카드 뒤집기' },
  { id: 'jewel', label: '보석 게임' },
  { id: 'listen', label: '듣고 쓰기' },
  { id: 'speed', label: '스피드 퀴즈' },
];
const SERIES = [
  { key: 'memory', label: '카드 뒤집기', cls: 'c-memory' },
  { key: 'jewel', label: '보석 게임', cls: 'c-jewel' },
  { key: 'listen', label: '듣고 쓰기', cls: 'c-listen' },
  { key: 'speed', label: '스피드 퀴즈', cls: 'c-speed' },
];
const GAME_NAME = { memory: '카드 뒤집기', jewel: '보석 게임', listen: '듣고 쓰기', speed: '스피드 퀴즈' };
const GAME_SHORT = { memory: '카드', jewel: '보석', listen: '듣기', speed: '퀴즈' };
const COLUMNS = [
  { key: 'num', label: '번호', dir: 'asc' },
  { key: 'student', label: '학생', dir: 'asc' },
  { key: 'last', label: '마지막 학습', dir: 'desc' },
  { key: 'plays', label: '판 수', dir: 'desc' },
  { key: 'rate', label: '성공률', dir: 'desc' },
  { key: 'memory', label: '카드 뒤집기 최고', dir: 'desc' },
  { key: 'jewel', label: '보석 최고 미션', dir: 'desc' },
  { key: 'score', label: '최고 점수', dir: 'desc' },
];
const ERROR_TEXT = {
  NETWORK: '기록 서버에 연결할 수 없어요. 인터넷 연결과 config.js의 서버 주소를 확인해 주세요.',
  BAD_CODE: '교사 코드가 바뀌었어요. 다시 로그인해 주세요.',
  TOO_MANY: '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.',
  NOT_CONFIGURED: '기록 서버의 비밀값(SHEET_ID 등)이 아직 설정되지 않았어요.',
  SHEET_ERROR: '기록 서버가 구글 시트를 열지 못했어요. 시트 공유 설정을 확인해 주세요.',
  BAD_RESPONSE: '기록 서버의 답을 읽지 못했어요. 서버 주소를 확인해 주세요.',
};
const errorText = (code) => ERROR_TEXT[code] || '기록을 불러오지 못했어요. 잠시 뒤에 다시 해 주세요.';

export const title = () => '학습 기록';

// ---- 거르기 기억 (이 탭에만) ----
function readFilters() {
  try { return JSON.parse(window.sessionStorage.getItem(FILTER_KEY)) || {}; } catch { return {}; }
}
function saveFilters(filters) {
  try { window.sessionStorage.setItem(FILTER_KEY, JSON.stringify(filters)); } catch { /* 기억하지 않음 */ }
}
function validFilters(saved, records, data) {
  const options = data.classOptions(records);
  const keys = options.length > 1 ? ['all', ...options.map((o) => o.key)] : options.map((o) => o.key);
  return {
    classKey: keys.includes(saved.classKey) ? saved.classKey : data.defaultClassKey(records),
    period: PERIODS.some((p) => p.id === saved.period) ? saved.period : '30d',
    game: GAME_FILTERS.some((g) => g.id === saved.game) ? saved.game : 'all',
  };
}

export async function load(ctx) {
  const { data } = ctx.services;
  let res;
  try {
    res = await data.getTeacherRecords();
  } catch (err) {
    return { error: (err && err.code) || 'UNKNOWN' };
  }
  return {
    ...res,
    error: null,
    filters: validFilters(readFilters(), res.records, data),
    sort: { key: 'num', dir: 'asc' },
    selected: null,
  };
}

// ---- 조각 ----

function header(d, user) {
  const sub = [user.school, d.mode === 'demo' || user.demo ? '체험 모드' : ''].filter(Boolean).join(' · ');
  return html`
  <header class="subbar">
    ${logo({ teacher: true, hideEnglishOnSmall: true })}
    ${player({ avatar: user.avatar, name: '선생님', sub })}
    <button class="btn btn--sm" type="button" data-action="logout">${icon('i-door')}<span class="hide-sm" aria-hidden="true">로그아웃</span><span class="sr-only">로그아웃</span></button>
  </header>`;
}

function rangeText(filters, options, nowMs, data) {
  const cls = filters.classKey === 'all' ? '모든 반' : (options.find((o) => o.key === filters.classKey) || {}).label || '';
  const period = PERIODS.find((p) => p.id === filters.period);
  const start = data.periodStart(filters.period, nowMs);
  const span = start === null ? '' : ` (${formatMonthDay(start)} – 오늘)`;
  const game = filters.game === 'all' ? '' : ` · ${GAME_NAME[filters.game]}`;
  return `${cls} · ${period ? period.label : ''}${span}${game}`;
}

function classSelect(filters, options) {
  return html`${options.length > 1 ? html`<option value="all"${filters.classKey === 'all' ? html` selected` : ''}>모든 반</option>` : ''}${options.length
    ? options.map((o) => html`<option value="${o.key}"${o.key === filters.classKey ? html` selected` : ''}>${o.label}</option>`)
    : html`<option value="all">기록 없음</option>`}`;
}

function filterBar(filters, options) {
  const chips = (name, list, current) => list.map((x) => html`<button class="fchip" type="button" data-${name}="${x.id}" aria-pressed="${x.id === current ? 'true' : 'false'}">${x.label}</button>`);
  return html`
      <div class="dfilters" role="group" aria-label="기록 거르기">
        <label class="dfilter"><span class="dfilter__label">반</span><select class="input dselect" id="f-class"${options.length ? '' : html` disabled`}>${classSelect(filters, options)}</select></label>
        <div class="dfilter"><span class="dfilter__label" id="f-period-l">기간</span><div class="chips" role="group" aria-labelledby="f-period-l">${chips('period', PERIODS, filters.period)}</div></div>
        <div class="dfilter"><span class="dfilter__label" id="f-game-l">게임</span><div class="chips" role="group" aria-labelledby="f-game-l">${chips('game', GAME_FILTERS, filters.game)}</div></div>
      </div>`;
}

function kpis(summary) {
  const { students, plays, cleared, avgRate, topGame } = summary;
  const pct = toPercentNumber(avgRate);
  return html`
        <section class="kpi kpi--yellow" aria-labelledby="k1">
          <h2 class="kpi__label" id="k1">참여 학생</h2>
          <p class="kpi__big num">${formatNumber(students)}<small>명</small></p>
          <p class="kpi__note">한 판 이상 한 학생</p>
        </section>
        <section class="kpi" aria-labelledby="k2">
          <h2 class="kpi__label" id="k2">총 판 수</h2>
          <p class="kpi__big num">${formatNumber(plays)}<small>판</small></p>
          <p class="kpi__note">${plays ? `성공 ${formatNumber(cleared)}판 · 실패 ${formatNumber(plays - cleared)}판` : '아직 기록이 없어요'}</p>
        </section>
        <section class="kpi" aria-labelledby="k3">
          <h2 class="kpi__label" id="k3">평균 성공률</h2>
          ${avgRate === null
            ? html`<p class="kpi__big num">—</p><p class="kpi__note">아직 기록이 없어요</p>`
            : html`<p class="kpi__big num">${pct}<small>%</small></p><span class="bar bar--wide" aria-hidden="true"><i style="width:${pct}%"></i></span><p class="kpi__note">학생별 성공률의 평균</p>`}
        </section>
        <section class="kpi" aria-labelledby="k4">
          <h2 class="kpi__label" id="k4">가장 많이 한 게임</h2>
          ${topGame
            ? html`<div class="kpi__game">${art(topGame.game)}<p><b>${GAME_NAME[topGame.game]}</b><span class="dot num">${formatNumber(topGame.plays)}</span>판</p></div>`
            : html`<p class="kpi__note kpi__empty">아직 없어요</p>`}
        </section>`;
}

function chartLegend(daily) {
  return html`${SERIES.map((s) => {
    const total = daily.reduce((sum, d) => sum + d[s.key], 0);
    return html`<li><i class="sw ${s.cls}" aria-hidden="true"></i>${s.label} <b class="num">${formatNumber(total)}</b>판</li>`;
  })}`;
}

function dayChart(daily, width, nowMs, data) {
  const totals = daily.map((d) => SERIES.reduce((sum, s) => sum + (d[s.key] || 0), 0));
  const sum = totals.reduce((a, b) => a + b, 0);
  const peak = totals.indexOf(Math.max(...totals));
  const parts = SERIES.map((s) => `${s.label} ${daily.reduce((a, d) => a + d[s.key], 0)}판`).join(', ');
  const desc = sum
    ? `최근 14일 동안 모두 ${sum}판 (${parts}). 가장 많이 한 날은 ${formatMonthDay(Date.parse(`${daily[peak].day}T12:00:00+09:00`))} ${totals[peak]}판이에요.`
    : '최근 14일 동안 기록이 없어요.';
  return stackedBarChart({
    days: daily, series: SERIES, width, titleId: 'day-chart-t', descId: 'day-chart-d',
    title: '최근 14일 날짜별 판 수', desc, todayKey: data.dayKey(nowMs),
  });
}

// 자주 틀린 단어 (듣고 쓰기의 놓친 단어 + 스피드 퀴즈의 틀린 단어, 반·기간 거르기 적용). 단어를 누르면 발음(app.js의 data-speak)
function missedPanel(list) {
  if (!list.length) {
    return html`<p class="miss__empty">아직 놓치거나 틀린 단어가 없어요. 학생이 듣고 쓰기·스피드 퀴즈를 한 판 끝내면 여기에 보여요.</p>`;
  }
  const max = list[0].count || 1;
  return html`<ol class="misslist">${list.map((m, i) => html`<li><span class="misslist__rank num" aria-hidden="true">${i + 1}</span><button type="button" class="misslist__word" data-speak="${m.word}" aria-label="${m.word} 발음 듣기, ${m.count}번 놓치거나 틀림, 학생 ${m.students}명">${icon('i-speaker')}<span lang="en">${m.word}</span></button><span class="misslist__bar" aria-hidden="true"><i style="width:${Math.max(6, Math.round((m.count / max) * 100))}%"></i></span><span class="misslist__n" aria-hidden="true"><b class="num">${formatNumber(m.count)}</b>번 · ${formatNumber(m.students)}명</span></li>`)}</ol>`;
}

function memoryText(best) {
  return best ? html`<span class="prog-tag">${best.sem}</span>${best.level}단계` : '—';
}

function rowMarkup(r, nowMs, selected) {
  const pct = toPercentNumber(r.rate);
  const on = r.student === selected;
  return html`
                  <tr data-student="${r.student}"${on ? html` class="is-selected"` : ''}><td class="num">${r.num}</td><td><button type="button" class="who-btn" data-student="${r.student}" aria-controls="detail" aria-pressed="${on ? 'true' : 'false'}"><span>${r.label}</span></button></td><td>${formatRelative(r.lastAt, nowMs)}</td><td class="num">${formatNumber(r.plays)}판</td><td>${r.rate === null ? '—' : html`<span class="acc"><span class="bar"><i style="width:${pct}%"></i></span><span class="num">${pct}%</span></span>`}</td><td>${memoryText(r.memoryBest)}</td><td class="num">${r.jewelBest ? `미션 ${r.jewelBest}` : '—'}</td><td class="num">${r.best ? html`${formatNumber(r.best.score)}<span class="gtag gtag--${r.best.game}">${GAME_SHORT[r.best.game]}</span>` : '—'}</td></tr>`;
}

function tableMarkup(rows, sort, selected, nowMs, hasAny) {
  const head = COLUMNS.map((c) => {
    const active = sort.key === c.key;
    const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
    return html`<th scope="col" aria-sort="${ariaSort}"><button type="button" class="sort" data-sort="${c.key}">${c.label}<span class="sort__mark" aria-hidden="true">${active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span></button></th>`;
  });
  const body = rows.length
    ? rows.map((r) => rowMarkup(r, nowMs, selected))
    : html`<tr><td class="tbl__empty" colspan="${COLUMNS.length}">${hasAny
      ? '이 조건에 맞는 기록이 없어요. 반·기간·게임을 바꿔 보세요.'
      : '아직 기록이 없어요. 학생이 게임을 한 판 끝내면 여기에 보여요.'}</td></tr>`;
  return html`
            <div class="table-wrap" tabindex="0" role="region" aria-label="학생별 기록 표, 옆으로 넘겨 볼 수 있어요">
              <table>
                <caption class="sr-only">학생별 학습 기록. 열 제목 단추를 누르면 정렬하고, 학생 단추를 누르면 자세한 기록이 열려요.</caption>
                <thead><tr>${head}</tr></thead>
                <tbody>${body}</tbody>
              </table>
            </div>`;
}

const PLACEHOLDER = html`
        <div class="detail__empty">
          ${icon('i-arrow', 'detail__arrow')}
          <h2 class="detail__title" id="detail-h">학생 자세히 보기</h2>
          <p>목록에서 학생을 누르면 점수 추이, 게임별 진행, 최근 기록이 여기에 보여요.</p>
        </div>`;

function cells(total, on, label, extra = '') {
  return html`<span class="cells${extra}" role="img" aria-label="${label}">${Array.from({ length: total }, (_, i) => html`<i${i < on ? html` class="on"` : ''}></i>`)}</span>`;
}

// 놓친·틀린 단어 수 (같은 단어는 한 번)
const missedCount = (r) => (r.missed ? new Set(r.missed.split(',').filter(Boolean)).size : 0);

function recordWhat(r) {
  if (r.game === 'memory') return `${r.sem} · ${r.level}단계`;
  if (r.game === 'listen') {
    const n = missedCount(r);
    return `${r.sem} · ${r.level}단계${n ? ` · 놓친 단어 ${n}개` : ''}`;
  }
  if (r.game === 'speed') {
    const n = missedCount(r);
    return `${r.sem} · ${r.level}단계 · ${r.moves}문제${n ? ` · 틀린 단어 ${n}개` : ''}`;
  }
  // 보석 학기 코스(sem 있음): '5-1 학기 코스 3단계 · ABOUT'. 기본 코스: '미션 31 · ART'(예전 그대로)
  if (r.sem) return `${r.sem} 학기 코스 ${r.level}단계${r.words ? ` · ${r.words.replace(/&/g, ' & ')}` : ''}`;
  return `미션 ${r.level}${r.words ? ` · ${r.words.replace(/&/g, ' & ')}` : ''}`;
}

function detailMarkup(det, nowMs) {
  const games = SERIES.filter((s) => det.series[s.key].length);
  const n = det.student.split('-')[2];
  return html`
        <div class="detail__head">
          ${avatar({ label: String(Number(n)), color: ['yellow', 'cobalt', 'red'][Number(n) % 3] })}
          <div class="detail__who"><h2 class="detail__title" id="detail-h" tabindex="-1">${det.label}</h2>
          <p class="detail__sub">모든 기록 ${formatNumber(det.plays)}판 · 성공 ${formatNumber(det.cleared)}판 · 마지막 ${formatRelative(det.lastAt, nowMs)}</p></div>
          <button class="btn btn--sm btn--icon detail__close" type="button" data-action="close-detail" aria-label="학생 기록 닫기 (Esc)">${icon('i-x')}</button>
        </div>

        <h3 class="mini-h">점수 추이 <small>게임마다 최근 20판</small></h3>
        <p class="dot-legend"><span><i class="pt pt--ok" aria-hidden="true"></i>성공</span><span><i class="pt pt--fail" aria-hidden="true"></i>실패</span></p>
        ${games.map((s) => html`
        <figure class="linefig">
          <figcaption><i class="sw ${s.cls}" aria-hidden="true"></i>${s.label} <small>${det.series[s.key].length}판</small></figcaption>
          <div class="chart-wrap" data-line="${s.key}"></div>
        </figure>`)}

        <h3 class="mini-h">게임별 진행</h3>
        <div class="prog">
          <p class="prog__title"><i class="sw c-memory" aria-hidden="true"></i>카드 뒤집기 <small>학기별로 깬 단계 (5단계)</small></p>
          <ul class="semlist">
            ${det.memory.map((m) => html`<li><span class="prog-tag">${m.sem}</span>${cells(5, m.cleared, `${m.sem} 학기 5단계 중 ${m.cleared}단계 깸`)}<b class="num">${m.cleared}/5</b></li>`)}
          </ul>
          <p class="prog__title"><i class="sw c-jewel" aria-hidden="true"></i>보석 게임 <small>가장 높이 깬 미션</small></p>
          <div class="jewel-prog">${cells(det.jewel.total, det.jewel.best, `${det.jewel.total}개 미션 중 ${det.jewel.best}번째까지 깸`, ' cells--many')}<b class="num">${det.jewel.best} / ${det.jewel.total}</b></div>
          ${det.jewelCourse.length ? html`<p class="prog__title"><i class="sw c-jewel" aria-hidden="true"></i>보석 학기 코스 <small>학기별로 깬 단계 (${det.jewelCourseLevels}단계) · 판 수</small></p>
          <ul class="semlist semlist--course">
            ${det.jewelCourse.map((m) => html`<li><span class="prog-tag">${m.sem}</span>${cells(det.jewelCourseLevels, m.cleared, `보석 ${m.sem} 학기 코스 ${det.jewelCourseLevels}단계 중 ${m.cleared}단계 깸, ${m.plays}판`, ' cells--course')}<b class="num">${m.cleared}/${det.jewelCourseLevels} · ${m.plays}판</b></li>`)}
          </ul>` : ''}
          <p class="prog__title"><i class="sw c-listen" aria-hidden="true"></i>듣고 쓰기 <small>학기별로 깬 단계 (5단계)</small></p>
          <ul class="semlist">
            ${det.listen.map((m) => html`<li><span class="prog-tag">${m.sem}</span>${cells(5, m.cleared, `듣고 쓰기 ${m.sem} 학기 5단계 중 ${m.cleared}단계 깸`, ' cells--listen')}<b class="num">${m.cleared}/5</b></li>`)}
          </ul>
          <p class="prog__title"><i class="sw c-speed" aria-hidden="true"></i>스피드 퀴즈 <small>학기별로 깬 단계 (5단계)</small></p>
          <ul class="semlist">
            ${det.speed.map((m) => html`<li><span class="prog-tag">${m.sem}</span>${cells(5, m.cleared, `스피드 퀴즈 ${m.sem} 학기 5단계 중 ${m.cleared}단계 깸`, ' cells--speed')}<b class="num">${m.cleared}/5</b></li>`)}
          </ul>
        </div>

        <h3 class="mini-h">최근 기록 <small>${det.recent.length}개</small></h3>
        <ol class="recent">
          ${det.recent.map((r) => html`<li><time datetime="${r.ts}">${formatDateTime(r.t)}</time><span class="gtag gtag--${r.game}">${GAME_SHORT[r.game]}</span><span class="recent__what">${recordWhat(r)}</span><b class="num">${formatNumber(r.score)}점</b>${r.cleared
            ? html`<span class="badge badge--ok">${icon('i-check')}성공</span>`
            : html`<span class="badge badge--fail">${icon('i-x')}실패</span>`}</li>`)}
        </ol>`;
}

function errorView(d, user) {
  const code = d.error;
  return html`
<div class="screen" data-screen="dashboard">
  ${header(d, user)}
  <main class="dash dash--error" id="main" tabindex="-1">
    <section class="win dash-error" aria-labelledby="err-h">
      ${winBar('ERROR.EXE')}
      <div class="win__body">
        ${icon('i-alert', 'lost__icon')}
        <h1 class="h-lg" id="err-h" tabindex="-1">기록을 불러오지 못했어요</h1>
        <p class="dash-error__text">${errorText(code)}</p>
        <div class="dash-error__actions">
          <button class="btn btn--primary gloss" type="button" data-action="retry">${icon('i-refresh')}<span>다시 시도</span></button>
          <button class="btn" type="button" data-action="relogin">${icon('i-key')}<span>다시 로그인</span></button>
        </div>
      </div>
    </section>
  </main>
</div>`;
}

export function view(d, ctx) {
  const user = ctx.user;
  if (d.error) return errorView(d, user);
  const { data } = ctx.services;
  const nowMs = Date.now();
  const options = data.classOptions(d.records);
  const sum = data.summarize(d.records, d.filters, nowMs);
  const rows = data.sortRows(sum.rows, d.sort.key, d.sort.dir);

  return html`
<div class="screen" data-screen="dashboard">
  ${header(d, user)}
  ${d.mode === 'demo' ? (siteLocked()
    ? html`<p class="demo-band" role="note" data-lock="site">${icon('i-alert')}<span><b>체험 모드:</b> 예시 데이터예요. 이 사이트 주소가 config.js의 RECORD_SITE와 달라서 기록을 보내지 않아요. SHARE.md를 보세요.</span></p>`
    : html`<p class="demo-band" role="note">${icon('i-alert')}<span><b>체험 모드:</b> 예시 데이터예요. 기록 서버를 연결하면 우리 반 기록이 보여요.</span></p>`) : ''}

  <main class="dash" id="main" tabindex="-1">
    <div class="dash__head">
      <div>
        <h1 class="h-lg" tabindex="-1">학습 기록</h1>
        <p class="range" id="dash-range">${rangeText(d.filters, options, nowMs, data)}</p>
      </div>
      <div class="dash__tools">
        <a class="btn btn--sm" href="#/words">${icon('i-arrow')}<span>단어 목록</span></a>
        <p class="fetched" aria-live="polite">불러온 시각 <b class="num" id="dash-fetched">${formatClock(d.fetchedAt)}</b></p>
        <button class="btn btn--sm" type="button" data-action="refresh"><span class="spin" aria-hidden="true"></span>${icon('i-refresh')}<span class="btn__text">새로고침</span></button>
        <button class="btn btn--sm btn--cobalt" type="button" data-action="csv">${icon('i-download')}<span>CSV 내려받기</span></button>
      </div>
    </div>
    <p class="dash__hint">${icon('i-check')}<span>학생은 학년·반·번호를 골라 바로 들어가요. 학생 아이디를 따로 만들지 않아도 돼요.</span></p>

    <div id="dash-filters">${filterBar(d.filters, options)}</div>

    <div class="kpis" id="kpis">${kpis(sum.summary)}</div>

    <div class="dash__grid">
      <div class="dash__col">
        <section class="win" aria-labelledby="chart-h">
          ${winBar('CLASS.EXE')}
          <div class="win__body chart-box">
            <div class="sec-head"><h2 class="sec-title" id="chart-h">최근 14일 판 수</h2><ul class="legend" id="chart-legend">${chartLegend(sum.daily)}</ul></div>
            <div class="chart-wrap" id="day-chart">${dayChart(sum.daily, 720, nowMs, data)}</div>
          </div>
        </section>

        <section class="win" aria-labelledby="miss-h">
          ${winBar('WORDS.EXE')}
          <div class="win__body miss-box">
            <div class="sec-head"><h2 class="sec-title" id="miss-h">자주 틀린 단어</h2><p class="miss__note">듣고 쓰기에서 놓치거나 스피드 퀴즈에서 틀린 횟수 · 상위 10개 · 반·기간 거르기 적용 · 단어를 누르면 발음</p></div>
            <div id="miss-box">${missedPanel(data.missedWords(d.records, d.filters, nowMs))}</div>
          </div>
        </section>

        <section class="win" aria-labelledby="tbl-h">
          ${winBar('STUDENTS.EXE')}
          <div class="win__body tbl">
            <div class="sec-head"><h2 class="sec-title" id="tbl-h">학생별 기록</h2><p class="tbl__count" aria-live="polite"><b class="num" id="row-count">${rows.length}</b>명</p></div>
            <div id="tbl-box">${tableMarkup(rows, d.sort, d.selected, nowMs, d.records.length > 0)}</div>
          </div>
        </section>
      </div>

      <aside class="win detail" id="detail" aria-labelledby="detail-h">
        ${winBar('STUDENT.EXE')}
        <div class="win__body detail__body" id="detail-body">${PLACEHOLDER}</div>
      </aside>
    </div>
  </main>
</div>`;
}

export function mount(root, d, ctx) {
  const { auth, data } = ctx.services;
  let alive = true;
  const offs = [];
  const on = (el, type, fn) => {
    if (!el) return;
    el.addEventListener(type, fn);
    offs.push(() => el.removeEventListener(type, fn));
  };

  const logout = async () => {
    await auth.signOut();
    if (!alive) return;
    ctx.navigate('/', { replace: true });
    ctx.toast('로그아웃했어요.');
  };
  on(root.querySelector('[data-action="logout"]'), 'click', logout);

  if (d.error) {
    on(root.querySelector('[data-action="retry"]'), 'click', () => ctx.reload());
    on(root.querySelector('[data-action="relogin"]'), 'click', async () => {
      await auth.signOut();
      if (alive) ctx.navigate('/login/teacher', { replace: true });
    });
    return () => { alive = false; offs.forEach((off) => off()); };
  }

  const state = d; // records, filters, sort, selected, fetchedAt, mode
  let summary = null;
  const $ = (sel) => root.querySelector(sel);
  const narrow = () => window.matchMedia('(max-width:1100px)').matches;

  // ---- 그리기 ----
  // 차트는 상자 너비를 재서 그 너비로 그린다(글자가 작아지지 않게). 너비가 같으면 다시 그리지 않는다
  let dayWidth = 0;
  let detailWidth = 0;
  function renderDayChart(force = true) {
    const box = $('#day-chart');
    if (!box || !summary) return;
    const width = Math.max(280, Math.floor(box.clientWidth));
    if (!force && width === dayWidth) return;
    dayWidth = width;
    box.innerHTML = String(dayChart(summary.daily, width, Date.now(), data));
  }

  function renderTable() {
    const nowMs = Date.now();
    const rows = data.sortRows(summary.rows, state.sort.key, state.sort.dir);
    $('#tbl-box').innerHTML = String(tableMarkup(rows, state.sort, state.selected, nowMs, state.records.length > 0));
    $('#row-count').textContent = String(rows.length);
  }

  function renderBody() {
    const nowMs = Date.now();
    summary = data.summarize(state.records, state.filters, nowMs);
    const options = data.classOptions(state.records);
    $('#dash-range').textContent = rangeText(state.filters, options, nowMs, data);
    $('#kpis').innerHTML = String(kpis(summary.summary));
    $('#chart-legend').innerHTML = String(chartLegend(summary.daily));
    $('#miss-box').innerHTML = String(missedPanel(data.missedWords(state.records, state.filters, nowMs)));
    renderDayChart();
    renderTable();
  }

  function renderDetailCharts(force = true) {
    if (!state.selected) return;
    const first = root.querySelector('#detail-body [data-line]');
    const measured = first ? Math.floor(first.clientWidth) : 0;
    if (!force && measured === detailWidth) return;
    detailWidth = measured;
    const det = data.studentDetail(state.records, state.selected);
    if (!det) return;
    root.querySelectorAll('#detail-body [data-line]').forEach((box) => {
      const key = box.dataset.line;
      const series = SERIES.find((s) => s.key === key);
      const list = det.series[key] || [];
      if (!series || !list.length) return;
      const width = Math.max(240, Math.floor(box.clientWidth));
      const best = Math.max(...list.map((r) => r.score));
      box.innerHTML = String(scoreLineChart({
        points: list.map((r) => ({
          day: data.dayKey(r.t),
          score: r.score,
          cleared: r.cleared,
          tip: `${formatDateTime(r.t)} · ${recordWhat(r)} · ${formatNumber(r.score)}점 · ${r.cleared ? '성공' : '실패'}`,
        })),
        width, cls: series.cls, titleId: `line-${key}-t`, descId: `line-${key}-d`,
        title: `${series.label} 점수 추이`,
        desc: `최근 ${list.length}판, 최고 ${formatNumber(best)}점, 마지막 ${formatNumber(list[list.length - 1].score)}점.`,
      }));
    });
  }

  function markSelected() {
    root.querySelectorAll('#tbl-box tr[data-student]').forEach((tr) => {
      const isOn = tr.dataset.student === state.selected;
      tr.classList.toggle('is-selected', isOn);
      const b = tr.querySelector('.who-btn');
      if (b) b.setAttribute('aria-pressed', String(isOn));
    });
  }

  function openDetail(studentId, { focus = true } = {}) {
    const det = data.studentDetail(state.records, studentId);
    if (!det) { closeDetail({ focus: false }); return; }
    state.selected = studentId;
    $('#detail').classList.add('is-open');
    $('#detail-body').innerHTML = String(detailMarkup(det, Date.now()));
    markSelected();
    renderDetailCharts();
    if (focus) {
      if (narrow()) $('#detail').scrollIntoView({ behavior: ctx.reduceMotion ? 'auto' : 'smooth', block: 'start' });
      const h = $('#detail-h');
      if (h) h.focus({ preventScroll: !narrow() });
    }
  }

  function closeDetail({ focus = true } = {}) {
    const was = state.selected;
    state.selected = null;
    $('#detail').classList.remove('is-open');
    $('#detail-body').innerHTML = String(PLACEHOLDER);
    markSelected();
    if (focus && was) {
      const b = root.querySelector(`.who-btn[data-student="${was}"]`);
      if (b) b.focus();
    }
  }

  // ---- 거르기 ----
  function setFilters(next) {
    state.filters = { ...state.filters, ...next };
    saveFilters(state.filters);
    renderBody();
  }
  on($('#dash-filters'), 'change', (event) => {
    if (event.target.id === 'f-class') setFilters({ classKey: event.target.value });
  });
  on($('#dash-filters'), 'click', (event) => {
    const chip = event.target.closest('.fchip');
    if (!chip) return;
    const group = chip.parentElement;
    group.querySelectorAll('.fchip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    if (chip.dataset.period) setFilters({ period: chip.dataset.period });
    if (chip.dataset.game) setFilters({ game: chip.dataset.game });
  });

  // ---- 목록: 정렬, 학생 누르기 ----
  on($('#tbl-box'), 'click', (event) => {
    const sortBtn = event.target.closest('.sort');
    if (sortBtn) {
      const key = sortBtn.dataset.sort;
      const col = COLUMNS.find((c) => c.key === key);
      state.sort = state.sort.key === key
        ? { key, dir: state.sort.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: col ? col.dir : 'asc' };
      renderTable();
      const again = root.querySelector(`.sort[data-sort="${key}"]`);
      if (again) again.focus();
      return;
    }
    const who = event.target.closest('.who-btn') || event.target.closest('tr[data-student]');
    if (who && who.dataset.student) openDetail(who.dataset.student);
  });

  on($('#detail'), 'click', (event) => {
    if (event.target.closest('[data-action="close-detail"]')) closeDetail();
  });
  on(document, 'keydown', (event) => {
    if (event.key === 'Escape' && state.selected) {
      event.preventDefault();
      closeDetail();
    }
  });

  // ---- 새로고침 ----
  const refreshBtn = $('[data-action="refresh"]');
  on(refreshBtn, 'click', async () => {
    if (refreshBtn.getAttribute('aria-busy') === 'true') return;
    refreshBtn.setAttribute('aria-busy', 'true');
    const label = refreshBtn.querySelector('.btn__text');
    label.textContent = '불러오는 중…';
    let res = null;
    let code = null;
    try {
      res = await data.getTeacherRecords();
    } catch (err) {
      code = (err && err.code) || 'UNKNOWN';
    }
    if (!alive) return;
    refreshBtn.removeAttribute('aria-busy');
    label.textContent = '새로고침';
    if (!res) {
      ctx.toast(errorText(code));
      if (code === 'BAD_CODE') {
        await auth.signOut();
        if (alive) ctx.navigate('/login/teacher', { replace: true });
      }
      return;
    }
    state.records = res.records;
    state.fetchedAt = res.fetchedAt;
    state.filters = validFilters(state.filters, state.records, data);
    $('#dash-fetched').textContent = formatClock(state.fetchedAt);
    $('#dash-filters').innerHTML = String(filterBar(state.filters, data.classOptions(state.records)));
    renderBody();
    if (state.selected) openDetail(state.selected, { focus: false });
    ctx.toast(`기록을 새로 불러왔어요. 모두 ${formatNumber(state.records.length)}줄`);
  });

  // ---- CSV 내려받기 (지금 거르기 그대로) ----
  on($('[data-action="csv"]'), 'click', () => {
    const list = summary ? summary.filtered : [];
    if (!list.length) { ctx.toast('내려받을 기록이 없어요.'); return; }
    const blob = new Blob([data.toCsv(list)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    a.href = url;
    a.download = `fun-english-기록-${today}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx.toast(`CSV 파일을 내려받았어요. 기록 ${formatNumber(list.length)}줄`);
  });

  // ---- 크기가 바뀌면 차트를 그 너비로 다시 그린다 ----
  let frame = 0;
  const onResize = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { renderDayChart(false); renderDetailCharts(false); });
  };
  let observer = null;
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(onResize);
    observer.observe($('#day-chart'));
    observer.observe($('#detail'));
  } else {
    on(window, 'resize', onResize);
  }

  renderBody();

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    if (observer) observer.disconnect();
    offs.forEach((off) => off());
  };
}
