// Moonlit Ledger — shared constants, palette keyframes, tiny math helpers.
export const W = 1280;
export const H = 720;
export const SURFACE = 300;          // y of the waterline
export const BOTTOM = 692;           // lake bed
export const DOCK_X = 292;           // end of the dock
export const FISHER_X = 196;
export const DOCK_Y = 288;
export const DAY_SECONDS = 300;      // one full dawn-to-night day
export const SAVE_KEY = 'moonlit-ledger-save-v1';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
export const TAU = Math.PI * 2;

// Deterministic RNG so screenshot staging (and replays) are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const rand = (rng, a, b) => a + rng() * (b - a);
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

export function fmtCoins(n) { return Math.round(n).toLocaleString('en-US'); }
export function fmtWeight(kg) { return kg >= 1 ? kg.toFixed(2) + ' kg' : Math.round(kg * 1000) + ' g'; }

// Sky / water palette keyframes across the day clock (t: 0 dawn .. 1 night).
export const PALETTES = [
  { t: 0.00, name: 'Dawn',      skyTop: '#5b6fae', skyMid: '#e8a37c', skyLow: '#ffd9a0', sun: '#ffb36b', waterTop: '#3d6f8e', waterBot: '#16324a', hill: '#4a5d7e', hill2: '#39496a', glow: 0.55 },
  { t: 0.18, name: 'Morning',   skyTop: '#6fb7e8', skyMid: '#bfe6f5', skyLow: '#fff3d6', sun: '#ffe9a8', waterTop: '#3f93b8', waterBot: '#174a66', hill: '#5d8563', hill2: '#47684e', glow: 0.8 },
  { t: 0.42, name: 'Midday',    skyTop: '#4aa3e0', skyMid: '#a5dcf2', skyLow: '#eafbf2', sun: '#fff6c9', waterTop: '#35a3c4', waterBot: '#12506e', hill: '#63916a', hill2: '#4c7354', glow: 1.0 },
  { t: 0.66, name: 'Afternoon', skyTop: '#5d9fd6', skyMid: '#c4e2ee', skyLow: '#ffe8bd', sun: '#ffdf8e', waterTop: '#3b8fb4', waterBot: '#174a66', hill: '#5f8262', hill2: '#48684f', glow: 0.9 },
  { t: 0.85, name: 'Dusk',      skyTop: '#4b4a86', skyMid: '#c96f7e', skyLow: '#ffb36b', sun: '#ff8f4d', waterTop: '#35617f', waterBot: '#122a42', hill: '#44476e', hill2: '#34375a', glow: 0.5 },
  { t: 1.00, name: 'Night',     skyTop: '#101736', skyMid: '#24305e', skyLow: '#3d4a7a', sun: '#f4f0d8', waterTop: '#1d4258', waterBot: '#0a1e30', hill: '#1c2444', hill2: '#141b36', glow: 0.25 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
export function paletteAt(dayT) {
  const t = clamp(dayT, 0, 1);
  let i = 0;
  while (i < PALETTES.length - 2 && PALETTES[i + 1].t < t) i++;
  const a = PALETTES[i], b = PALETTES[i + 1];
  const f = clamp((t - a.t) / Math.max(0.0001, b.t - a.t), 0, 1);
  const out = { name: f < 0.5 ? a.name : b.name, glow: lerp(a.glow, b.glow, f) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterBot', 'hill', 'hill2']) {
    out[k] = mixHex(a[k], b[k], f);
  }
  return out;
}
export function phaseName(dayT) { return paletteAt(dayT).name; }

// Rounded-rect path helper used by every panel and card.
export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(16,30,46,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,214,150,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
export function text(ctx, str, x, y, size, color, align = 'left', weight = '700', font = 'Georgia, serif') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}
