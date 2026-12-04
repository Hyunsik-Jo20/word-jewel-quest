// 그림 줄이기 · 격자 그림 나누기 (spec-teacher-words 4장, 2026-12-04 사용자 요청과 규칙 맞춤)
//
// ===== 규칙 (원본 그림 자르기 작업과 같은 규칙이다. 바꾸면 두 곳을 함께 바꾼다) =====
// [받는 파일]   png · jpg/jpeg · webp · gif(첫 장면). svg(그림 안에 스크립트를 넣을 수 있음)·heic는 받지 않는다. 10MB까지.
// [크기·바탕]   200×200 정사각형, 흰색 불투명 바탕(투명 아님). 기존 memory/images 그림 70장과 같은 크기.
// [한 장 그림]  잘리지 않게(contain) 가운데에 놓는다.
// [저장 형식]   WebP 품질 0.85 → 0.7 → 0.55. 그래도 data URL이 45,000자(시트 칸 한도 5만 자에서 여유를 뺀 값)를 넘으면
//               160×160으로 같은 순서를 한 번 더. Safari처럼 캔버스를 WebP로 저장하지 못하는 브라우저는 JPEG로 같은 순서.
//               그래도 넘으면 TOO_COMPLEX("그림이 너무 복잡해요").
// [격자 나누기] ChatGPT 등으로 한 장에 여러 그림을 만든 뒤 칸마다 자른다. 기본 3열×2행(가로 1536×1024). 3×2·2×3·2×2·3×3.
//               ① 흰 여백 줄(세로·가로로 거의 흰 띠)을 찾아 칸 경계를 정한다. 못 찾으면 그 경계는 똑같이 나눈다.
//               ② 칸마다 테두리 안쪽 4%를 잘라 경계선을 없앤다.
//               ③ 거의 흰색(RGB 각 240 이상, 또는 거의 투명) 여백을 다듬어 그림 부분만 남긴다. 남는 것이 없으면 빈 칸.
//               ④ 정사각형 가운데에 여백 8%를 두고 놓는다(200×200, 흰 바탕) → 위 [저장 형식]을 통과한다.
//               ⑤ 순서는 왼쪽 위부터 가로로 1, 2, 3…
// [원본 저장소용 PNG] 200×200 흰 바탕 PNG, 60KB 이하(넘으면 색 단계를 64 → 32 → 16으로 줄여 다시). 파일 이름은 소문자 '영어.png'.
//
// 함수들은 바깥 상태를 쓰지 않는다(같은 입력 → 같은 결과). 화소 분석 함수(whiteShare·pickCut·findCuts·trimWhite)는
// ImageData 모양 { width, height, data }만 받는다. 캔버스는 opts.createCanvas(w, h)가 있으면 그것으로 만든다(Node 등에서 다시 쓰기 위해).

export const RULES = Object.freeze({
  size: 200,
  sizes: Object.freeze([200, 160]),
  qualities: Object.freeze([0.85, 0.7, 0.55]),
  maxChars: 45000,
  maxFileBytes: 10 * 1024 * 1024,
  white: 240,          // 이 값 이상이면 흰색으로 본다(R·G·B 각각)
  alphaClear: 16,      // 알파가 이보다 작으면(거의 투명) 흰색으로 본다
  whiteLine: 0.97,     // 한 줄(세로·가로)의 97% 이상이 흰색이면 흰 여백 줄
  searchBand: 0.18,    // 경계를 찾는 범위: 똑같이 나눈 자리에서 칸 너비의 ±18%
  borderCut: 0.04,     // 칸 테두리 안쪽 4%를 잘라 낸다
  pad: 0.08,           // 정사각형 안 여백 8%
  analyzeMax: 2048,    // 격자 분석은 긴 변을 이 크기 이하로 줄여서 한다
  pngMaxBytes: 60 * 1024,
  pngLevels: Object.freeze([0, 64, 32, 16]), // PNG가 60KB를 넘을 때 차례로 줄일 색 단계(0 = 그대로)
  grids: Object.freeze([Object.freeze([3, 2]), Object.freeze([2, 3]), Object.freeze([2, 2]), Object.freeze([3, 3])]),
});

const opt = (opts, key) => (opts && opts[key] !== undefined ? opts[key] : RULES[key]);
const srcW = (s) => s.naturalWidth || s.videoWidth || s.width;
const srcH = (s) => s.naturalHeight || s.videoHeight || s.height;

function makeCanvas(w, h, opts) {
  const c = opts && typeof opts.createCanvas === 'function' ? opts.createCanvas(w, h) : document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ---- 파일 ----

// 받을 수 있는 파일인지: '' | 'EMPTY' | 'SVG' | 'HEIC' | 'TYPE' | 'TOO_BIG'
export function checkFile(file, opts) {
  if (!file) return 'EMPTY';
  const name = String(file.name || '').toLowerCase();
  const type = String(file.type || '').toLowerCase();
  if (type.includes('svg') || name.endsWith('.svg')) return 'SVG';
  if (/hei[cf]/.test(type) || /\.hei[cf]$/.test(name)) return 'HEIC';
  const okType = /^image\/(png|jpeg|jpg|pjpeg|webp|gif)$/.test(type);
  const okName = /\.(png|jpe?g|webp|gif)$/.test(name);
  if (!(okType || (!type && okName))) return 'TYPE';
  if (!file.size) return 'EMPTY';
  if (file.size > opt(opts, 'maxFileBytes')) return 'TOO_BIG';
  return '';
}

// 파일 → { source, width, height, close() }. 사진 방향(EXIF)은 브라우저가 바로잡는다. gif는 첫 장면.
export async function loadImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => { if (bmp.close) bmp.close(); } };
    } catch {
      /* 아래 <img> 방식으로 다시 */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('DECODE'));
      im.src = url;
    });
    if (img.decode) await img.decode().catch(() => {});
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

// ---- 그리기 ----

// 큰 그림을 한 번에 줄이면 거칠어지므로(특히 Safari) 반씩 여러 번 줄인 뒤 그린다.
function drawRegion(ctx, source, s, d, opts) {
  let src = source;
  let { x, y, w, h } = s;
  while (w > d.w * 2 && h > d.h * 2) {
    const nw = Math.max(1, Math.round(w / 2));
    const nh = Math.max(1, Math.round(h / 2));
    const c = makeCanvas(nw, nh, opts);
    const cx = c.getContext('2d');
    cx.imageSmoothingEnabled = true;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(src, x, y, w, h, 0, 0, nw, nh);
    src = c;
    x = 0; y = 0; w = nw; h = nh;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, x, y, w, h, d.x, d.y, d.w, d.h);
}

// 흰 바탕 size×size 캔버스 가운데에 그림(또는 그 일부 region)을 잘리지 않게 놓는다. padding: 한쪽 여백 비율(0~0.4)
export function drawContain(source, size, opts = {}) {
  const region = opts.region || { x: 0, y: 0, w: srcW(source), h: srcH(source) };
  const padding = Math.min(0.4, Math.max(0, opts.padding || 0));
  const canvas = makeCanvas(size, size, opts);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  const avail = Math.max(1, size - 2 * Math.round(size * padding));
  const k = Math.min(avail / region.w, avail / region.h);
  const w = Math.max(1, Math.round(region.w * k));
  const h = Math.max(1, Math.round(region.h * k));
  drawRegion(ctx, source, region, { x: Math.round((size - w) / 2), y: Math.round((size - h) / 2), w, h }, opts);
  return canvas;
}

// ---- 저장 형식 ----

// data URL을 풀었을 때의 바이트 수
export function dataUrlBytes(url) {
  const s = String(url || '');
  const i = s.indexOf(',');
  if (i < 0) return 0;
  const b64 = s.slice(i + 1);
  const padLen = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padLen);
}

export function formatBytes(n) {
  const v = Number(n) || 0;
  if (v < 1024) return `${v}B`;
  if (v < 1024 * 1024) return `${v < 10 * 1024 ? (v / 1024).toFixed(1) : Math.round(v / 1024)}KB`;
  return `${(v / (1024 * 1024)).toFixed(1)}MB`;
}

// render(size) → 캔버스. 크기·품질을 차례로 줄여 maxChars 이하 data URL을 만든다.
// → { dataUrl, mime, size, quality, chars, bytes } | { error: 'TOO_COMPLEX' }
// opts.forceJpeg: WebP를 건너뛴다(Safari 대체 경로 시험용)
export function encodeSteps(render, opts) {
  const maxChars = opt(opts, 'maxChars');
  let mime = opts && opts.forceJpeg ? 'image/jpeg' : 'image/webp';
  for (const size of opt(opts, 'sizes')) {
    const canvas = render(size);
    for (const q of opt(opts, 'qualities')) {
      let url = canvas.toDataURL(mime, q);
      if (mime === 'image/webp' && !url.startsWith('data:image/webp')) { // WebP로 저장하지 못하는 브라우저(Safari)
        mime = 'image/jpeg';
        url = canvas.toDataURL(mime, q);
      }
      if (url.length <= maxChars) return { dataUrl: url, mime, size, quality: q, chars: url.length, bytes: dataUrlBytes(url) };
    }
  }
  return { error: 'TOO_COMPLEX' };
}

// 한 장 그림 → 200×200(안 되면 160×160) data URL
export function shrinkImage(source, opts) {
  return encodeSteps((size) => drawContain(source, size, { ...opts, region: null, padding: 0 }), opts);
}

function canvasBlob(canvas, type) {
  if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({ type });
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('BLOB'))), type);
  });
}

// 색 단계 줄이기(포스터화): 채널마다 levels 단계로 맞춘다. 흰색(255)·검정(0)은 그대로 남는다. ImageData를 바로 고친다.
export function posterize(img, levels) {
  if (!levels || levels < 2 || levels >= 256) return img;
  const step = 255 / (levels - 1);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.round(Math.round(d[i] / step) * step);
    d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
    d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
  }
  return img;
}

// 원본 저장소용 PNG: 늘 200×200. 60KB를 넘으면 색 단계를 줄여(64 → 32 → 16단계) 다시 만든다
// (images-grade56/split_grid.py가 색 수를 줄이는 것과 같은 뜻). → { blob, size, bytes, levels, over }
export async function pngBlob(render, opts) {
  const max = opt(opts, 'pngMaxBytes');
  const size = opt(opts, 'size');
  let last = null;
  for (const levels of opt(opts, 'pngLevels')) {
    const canvas = render(size);
    if (levels) {
      const ctx = canvas.getContext('2d');
      ctx.putImageData(posterize(ctx.getImageData(0, 0, size, size), levels), 0, 0);
    }
    const blob = await canvasBlob(canvas, 'image/png');
    last = { blob, size, bytes: blob.size, levels, over: blob.size > max };
    if (!last.over) return last;
  }
  return last;
}

// ---- 화소 분석 (ImageData 모양만 받는 순수 함수) ----

function isWhite(d, i, white, clear) {
  return d[i + 3] < clear || (d[i] >= white && d[i + 1] >= white && d[i + 2] >= white);
}

// 세로줄(axis 'x')·가로줄(axis 'y')마다 흰 화소 비율 (0~1)
export function whiteShare(img, axis, opts) {
  const { width: W, height: H, data: d } = img;
  const white = opt(opts, 'white');
  const clear = opt(opts, 'alphaClear');
  const n = axis === 'x' ? W : H;
  const m = axis === 'x' ? H : W;
  const step = Math.max(1, Math.floor(m / 400));
  const out = new Float32Array(n);
  for (let a = 0; a < n; a += 1) {
    let hit = 0;
    let total = 0;
    for (let b = 0; b < m; b += step) {
      const x = axis === 'x' ? a : b;
      const y = axis === 'x' ? b : a;
      if (isWhite(d, (y * W + x) * 4, white, clear)) hit += 1;
      total += 1;
    }
    out[a] = total ? hit / total : 1;
  }
  return out;
}

// expected 둘레(±half)에서 칸 경계 자리 | null(못 찾음)
// - 흰 여백 줄이 이어진 띠를 찾는다. 띠 사이에 얇은 경계선(대부분 흰색이 아닌 줄, 너비 0.8% 이하)이 끼어 있으면 한 띠로 본다.
// - 가장 긴 띠를 고른다(길이가 같으면 expected에 가까운 것). 띠 안에 경계선이 있으면 그 선에서, 없으면 띠 가운데에서 자른다.
//   (경계선에서 잘라야 다음 단계의 테두리 4% 잘라내기로 선이 칸에 남지 않는다)
export function pickCut(share, expected, half, minShare) {
  const n = share.length;
  const lo = Math.max(1, Math.floor(expected - half));
  const hi = Math.min(n - 2, Math.ceil(expected + half));
  const maxGap = Math.max(2, Math.round(n * 0.008));
  const LINE_SHARE = 0.5; // 이보다 흰 비율이 낮은 줄 = 경계선 같은 줄
  // 1) 흰 띠
  const runs = [];
  let start = -1;
  for (let i = lo; i <= hi + 1; i += 1) {
    const on = i <= hi && share[i] >= minShare;
    if (on && start < 0) start = i;
    if (!on && start >= 0) { runs.push({ a: start, b: i - 1, lines: [] }); start = -1; }
  }
  // 2) 얇은 경계선을 사이에 둔 띠는 합친다
  const merged = [];
  for (const r of runs) {
    const prev = merged[merged.length - 1];
    if (prev) {
      const gapA = prev.b + 1;
      const gapB = r.a - 1;
      let line = gapB - gapA + 1 <= maxGap;
      for (let i = gapA; line && i <= gapB; i += 1) if (share[i] > LINE_SHARE) line = false;
      if (line) {
        prev.lines.push((gapA + gapB) / 2);
        prev.b = r.b;
        continue;
      }
    }
    merged.push({ ...r, lines: [] });
  }
  // 3) 가장 긴 띠
  let best = null;
  for (const r of merged) {
    const len = r.b - r.a + 1;
    const mid = (r.a + r.b) / 2;
    const dist = Math.abs(mid - expected);
    if (!best || len > best.len || (len === best.len && dist < best.dist)) best = { len, mid, dist, lines: r.lines };
  }
  if (!best || best.len < 2) return null;
  if (best.lines.length) {
    const line = best.lines.reduce((p, c) => (Math.abs(c - best.mid) < Math.abs(p - best.mid) ? c : p));
    return Math.round(line);
  }
  return Math.round(best.mid);
}

const equalCuts = (n, count) => Array.from({ length: count + 1 }, (_, k) => Math.round((k * n) / count));

// 칸 경계: { xs:[0, …, width], ys:[0, …, height], foundX:[bool], foundY:[bool] } (found: 흰 여백 줄을 찾았는지)
export function findCuts(img, cols, rows, opts) {
  const minShare = opt(opts, 'whiteLine');
  const band = opt(opts, 'searchBand');
  const along = (n, count, share) => {
    const cuts = [0];
    const found = [];
    for (let k = 1; k < count; k += 1) {
      const e = (k * n) / count;
      const c = pickCut(share, e, (band * n) / count, minShare);
      found.push(c !== null);
      cuts.push(c !== null ? c : Math.round(e));
    }
    cuts.push(n);
    for (let i = 1; i < cuts.length; i += 1) {
      if (cuts[i] <= cuts[i - 1] + 4) return { cuts: equalCuts(n, count), found: found.map(() => false) };
    }
    return { cuts, found };
  };
  const x = along(img.width, cols, whiteShare(img, 'x', opts));
  const y = along(img.height, rows, whiteShare(img, 'y', opts));
  return { xs: x.cuts, ys: y.cuts, foundX: x.found, foundY: y.found };
}

// rect 안에서 흰 여백을 다듬은 그림 부분 { x, y, w, h } | null(빈 칸)
// 점 몇 개(잡티)는 그림으로 치지 않는다: 줄마다 0.4% 이상이 흰색이 아니어야 그림 줄로 본다.
export function trimWhite(img, rect, opts) {
  const { width: W, data: d } = img;
  const white = opt(opts, 'white');
  const clear = opt(opts, 'alphaClear');
  const colHits = new Uint32Array(rect.w);
  const rowHits = new Uint32Array(rect.h);
  for (let y = 0; y < rect.h; y += 1) {
    const base = (rect.y + y) * W + rect.x;
    for (let x = 0; x < rect.w; x += 1) {
      if (!isWhite(d, (base + x) * 4, white, clear)) {
        colHits[x] += 1;
        rowHits[y] += 1;
      }
    }
  }
  const minCol = Math.max(1, Math.round(rect.h * 0.004));
  const minRow = Math.max(1, Math.round(rect.w * 0.004));
  let x0 = -1; let x1 = -1; let y0 = -1; let y1 = -1;
  for (let x = 0; x < rect.w; x += 1) if (colHits[x] >= minCol) { if (x0 < 0) x0 = x; x1 = x; }
  for (let y = 0; y < rect.h; y += 1) if (rowHits[y] >= minRow) { if (y0 < 0) y0 = y; y1 = y; }
  if (x0 < 0 || y0 < 0) return null;
  const box = { x: rect.x + x0, y: rect.y + y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  if (box.w < 3 || box.h < 3 || box.w * box.h < rect.w * rect.h * 0.002) return null;
  return box;
}

// ---- 격자 그림 나누기 ----

// 그림 한 장 → { width, height, cuts, cells:[{ index, row, col, rect, content, blank, render(size), dataUrl, mime, chars, bytes, error }] }
// cells 순서는 왼쪽 위부터 가로로(1, 2, 3…). 빈 칸은 blank:true, dataUrl 없음.
export function splitGrid(source, cols, rows, opts = {}) {
  const sw = srcW(source);
  const sh = srcH(source);
  const k = Math.min(1, opt(opts, 'analyzeMax') / Math.max(sw, sh));
  const W = Math.max(1, Math.round(sw * k));
  const H = Math.max(1, Math.round(sh * k));
  const work = makeCanvas(W, H, opts);
  const wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.fillStyle = '#ffffff'; // 투명한 곳은 흰색으로
  wctx.fillRect(0, 0, W, H);
  drawRegion(wctx, source, { x: 0, y: 0, w: sw, h: sh }, { x: 0, y: 0, w: W, h: H }, opts);
  const img = wctx.getImageData(0, 0, W, H);
  const cuts = findCuts(img, cols, rows, opts);
  const cut = opt(opts, 'borderCut');
  const pad = opt(opts, 'pad');
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x0 = cuts.xs[c];
      const y0 = cuts.ys[r];
      const cw = cuts.xs[c + 1] - x0;
      const ch = cuts.ys[r + 1] - y0;
      const ix = Math.round(cw * cut);
      const iy = Math.round(ch * cut);
      const inner = { x: x0 + ix, y: y0 + iy, w: Math.max(1, cw - 2 * ix), h: Math.max(1, ch - 2 * iy) };
      const content = trimWhite(img, inner, opts);
      const render = content
        ? (size) => drawContain(work, size, { createCanvas: opts.createCanvas, region: content, padding: pad })
        : null;
      const encoded = render ? encodeSteps(render, opts) : {};
      cells.push({
        index: cells.length + 1, row: r + 1, col: c + 1,
        rect: { x: x0, y: y0, w: cw, h: ch }, content, blank: !content, render, ...encoded,
      });
    }
  }
  return { width: W, height: H, cuts, cells };
}
