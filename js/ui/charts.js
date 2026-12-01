// 교사 대시보드 차트: 외부 라이브러리 없이 SVG를 직접 그린다.
// - 너비는 화면이 재서 넘긴다(글자가 줄어들지 않게). 모두 SafeHtml을 돌려준다.
// - 색만으로 구분하지 않도록: 범례는 화면이 HTML로 두고, 막대 위 수치와 마우스를 올리면 보이는 <title>을 둔다.
//   선 차트의 성공은 꽉 찬 점, 실패는 속이 빈 점으로 모양도 다르게 그린다.
// 색은 CSS 클래스(.c-memory, .c-jewel …)로 정한다: css/screens/dashboard.css

import { html } from '../lib/html.js';
import { formatNumber, dateParts } from '../lib/format.js';

const round = (n) => Math.round(n * 10) / 10;

// 0부터 시작하는 보기 좋은 최댓값 (1·2·5 × 10^n)
export function niceMax(value, min = 4) {
  const v = Math.max(min, value);
  const pow = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= v);
  return step * pow;
}

function yGrid({ left, right, top, base, max, width, format = formatNumber }) {
  const lines = [0, max / 2, max];
  return lines.map((v) => {
    const y = round(base - (v / max) * (base - top));
    // 눈금 글자는 정수일 때만 (2.5판 같은 눈금은 선만)
    return html`<line class="ch-grid" x1="${left}" x2="${width - right}" y1="${y}" y2="${y}"/>${Number.isInteger(v)
      ? html`<text class="ch-ylab" x="${left - 6}" y="${y + 4}" text-anchor="end">${format(v)}</text>` : ''}`;
  });
}

// 날짜별 쌓은 막대.
// days = [{ day:'2026-11-18', memory:3, jewel:1 }], series = [{ key, label, cls }]
export function stackedBarChart({ days, series, width, height = 230, titleId, descId, title, desc, todayKey }) {
  const left = 34;
  const right = 6;
  const top = 22;
  const bottom = 40;
  const base = height - bottom;
  const plotW = Math.max(10, width - left - right);
  const slot = plotW / days.length;
  const barW = Math.max(6, Math.min(30, slot * 0.62));
  const totals = days.map((d) => series.reduce((sum, s) => sum + (d[s.key] || 0), 0));
  const max = niceMax(Math.max(0, ...totals));
  const scale = (v) => (v / max) * (base - top);
  const showValues = slot >= 18;

  const bars = days.map((d, i) => {
    const { month, day, weekday } = dateParts(d.day);
    const x = round(left + i * slot + (slot - barW) / 2);
    const cx = round(left + i * slot + slot / 2);
    let y = base;
    const parts = series.map((s) => {
      const v = d[s.key] || 0;
      if (!v) return '';
      const h = Math.max(2, scale(v));
      y -= h;
      return html`<rect class="ch-bar ${s.cls}" x="${x}" y="${round(y)}" width="${round(barW)}" height="${round(h)}" rx="3"><title>${month}월 ${day}일(${weekday}) · ${s.label} ${v}판</title></rect>`;
    });
    const total = totals[i];
    const first = i === 0 || day === 1;
    const isToday = d.day === todayKey;
    return html`<g class="ch-day${isToday ? ' is-today' : ''}">${parts}${total && showValues
      ? html`<text class="ch-val" x="${cx}" y="${round(y - 6)}" text-anchor="middle">${total}</text>` : ''}<text class="ch-xlab" x="${cx}" y="${base + 17}" text-anchor="middle">${first ? `${month}/${day}` : day}</text><text class="ch-xsub" x="${cx}" y="${base + 32}" text-anchor="middle">${isToday ? '오늘' : weekday}</text></g>`;
  });

  return html`<svg class="chart" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}"><title id="${titleId}">${title}</title><desc id="${descId}">${desc}</desc>${yGrid({ left, right, top, base, max, width })}<line class="ch-axis" x1="${left}" x2="${width - right}" y1="${base}" y2="${base}"/>${bars}</svg>`;
}

// 점수 추이 선 차트 (한 게임). points = [{ day:'2026-11-18', score, cleared, tip }]
export function scoreLineChart({ points, width, height = 170, cls, titleId, descId, title, desc }) {
  const left = 46;
  const right = 14;
  const top = 18;
  const bottom = 28;
  const base = height - bottom;
  const plotW = Math.max(10, width - left - right);
  const max = niceMax(Math.max(0, ...points.map((p) => p.score)), 10);
  const n = points.length;
  const xAt = (i) => round(n === 1 ? left + plotW / 2 : left + (i * plotW) / (n - 1));
  const yAt = (v) => round(base - (v / max) * (base - top));
  const path = points.map((p, i) => `${xAt(i)},${yAt(p.score)}`).join(' ');

  // 날짜 눈금: 처음·끝, 점이 많으면 가운데도
  const labelIdx = [...new Set([0, n > 4 ? Math.floor((n - 1) / 2) : 0, n - 1])];
  const labels = labelIdx.map((i) => {
    const { month, day } = dateParts(points[i].day);
    const anchor = n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
    return html`<text class="ch-xlab" x="${xAt(i)}" y="${base + 19}" text-anchor="${anchor}">${month}/${day}</text>`;
  });
  const last = points[n - 1];

  return html`<svg class="chart" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId} ${descId}"><title id="${titleId}">${title}</title><desc id="${descId}">${desc}</desc>${yGrid({ left, right, top, base, max, width })}<line class="ch-axis" x1="${left}" x2="${width - right}" y1="${base}" y2="${base}"/>${n > 1 ? html`<polyline class="ch-line ${cls}" points="${path}"/>` : ''}${points.map((p, i) => html`<circle class="ch-dot ${cls}${p.cleared ? '' : ' is-fail'}" cx="${xAt(i)}" cy="${yAt(p.score)}" r="${p.cleared ? 5 : 4.5}"><title>${p.tip}</title></circle>`)}<text class="ch-val" x="${xAt(n - 1)}" y="${yAt(last.score) - 10}" text-anchor="${n === 1 ? 'middle' : 'end'}">${formatNumber(last.score)}</text>${labels}</svg>`;
}
