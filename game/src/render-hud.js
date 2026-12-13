// HUD, spot tabs, tension/power meters, prompts, catch card,
// the ledger (log) panel and the shop panel. Hit-rects exported for input.
import { W, H, SURFACE, TAU, clamp, rr, panel, text, fmtCoins, fmtWeight, phaseName } from './config.js';
import { SPOTS } from './spots.js';
import { BAITS, RODS } from './state.js';
import { SPECIES, RARITY_COLORS, speciesById } from './species.js';
import { dexProgress, rarityLabel } from './economy.js';
import { drawFish } from './render-fish.js';
import { castPreview } from './cast-and-bite.js';

export const tabRect = i => ({ x: W - 16 - (3 - i) * 162, y: 64, w: 154, h: 40 });
export const btnRect = i => ({ x: W - 14 - (4 - i) * 88, y: 9, w: 80, h: 36 });
export const SHOP = { x: 260, y: 96, w: 760, h: 528 };
export const baitRowRect = i => ({ x: SHOP.x + 28, y: SHOP.y + 118 + i * 62, w: 332, h: 54 });
export const rodRowRect = i => ({ x: SHOP.x + 400, y: SHOP.y + 118 + i * 62, w: 332, h: 54 });
export const LOGP = { x: W - 452, y: 116, w: 436, h: 520 };

export function hitRegions(G) {
  const regions = [];
  for (let i = 0; i < 3; i++) regions.push({ ...tabRect(i), action: 'tab', index: i });
  ['log', 'shop', 'pause', 'mute'].forEach((a, i) => regions.push({ ...btnRect(i), action: a }));
  if (G.panel === 'shop') {
    for (let i = 0; i < 4; i++) regions.push({ ...baitRowRect(i), action: 'bait', index: i });
    for (let i = 0; i < 4; i++) regions.push({ ...rodRowRect(i), action: 'rod', index: i });
  }
  return regions;
}

export function drawHud(ctx, G) {
  drawTopBar(ctx, G);
  drawSpotTabs(ctx, G);
  if (G.mode === 'charging') drawPowerAndArc(ctx, G);
  if (G.mode === 'fighting' && G.fight) drawTensionMeter(ctx, G);
  drawPrompt(ctx, G);
  if (G.message && G.time < G.messageUntil && G.mode !== 'title') {
    const wdt = Math.min(880, 30 + G.message.length * 9.4);
    panel(ctx, W / 2 - wdt / 2, 116, wdt, 42, 0.82);
    text(ctx, G.message, W / 2, 138, 19, '#ffe9bd', 'center', '600', 'Georgia, serif');
  }
  if (G.questToast && G.time < G.questToastUntil) {
    panel(ctx, W / 2 - 320, 166, 640, 44, 0.9);
    text(ctx, '★ ' + G.questToast, W / 2, 189, 20, '#ffd94d', 'center');
  }
  drawBaitBadge(ctx, G);
  if (G.panel === 'log') drawLogPanel(ctx, G);
  if (G.panel === 'shop') drawShopPanel(ctx, G);
  if (G.mode === 'card' && G.card) drawCatchCard(ctx, G);
}

function drawTopBar(ctx, G) {
  ctx.fillStyle = 'rgba(10,22,36,0.78)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(255,214,150,0.5)';
  ctx.fillRect(0, 54, W, 2);
  text(ctx, 'MOONLIT LEDGER', 18, 28, 21, '#ffd98a', 'left', '900');
  // Day clock dial.
  const cx = 252, cy = 27;
  ctx.strokeStyle = 'rgba(255,233,189,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.stroke();
  const a = Math.PI + G.dayT * Math.PI;
  ctx.fillStyle = G.dayT > 0.85 ? '#f4f0d8' : '#ffcf6b';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 10, cy + Math.sin(a) * 8, 4.6, 0, TAU); ctx.fill();
  text(ctx, `Day ${G.day} · ${phaseName(G.dayT)}`, 278, 28, 19, '#eaf4f8', 'left', '700');
  if (G.weather !== 'clear') {
    text(ctx, G.weather === 'rain' ? '☂ rain' : '≋ wind', 452, 28, 17, '#a8d4ea', 'left', '600');
  }
  // Counted catch: coins, catches, day value — always visible.
  drawStat(ctx, 505, '◉', fmtCoins(G.coins) + ' coins', '#ffd94d');
  drawStat(ctx, 652, '🐟', `${G.catchesToday} caught`, '#bfe8c8');
  drawStat(ctx, 782, '§', fmtCoins(G.valueToday) + ' today', '#ffd9a0');
  const labels = ['Ledger L', 'Shop B', G.paused ? 'Resume' : 'Pause P', G.muted ? 'Unmute' : 'Mute M'];
  labels.forEach((label, i) => {
    const r = btnRect(i);
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fillStyle = 'rgba(38,64,88,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 15, '#eaf4f8', 'center', '700', 'Verdana, sans-serif');
  });
}
function drawStat(ctx, x, icon, label, color) {
  text(ctx, icon, x, 28, 19, color, 'left', '900', 'Verdana, sans-serif');
  text(ctx, label, x + 26, 28, 19, '#f2f7f5', 'left', '800', 'Verdana, sans-serif');
}

function drawSpotTabs(ctx, G) {
  SPOTS.forEach((spot, i) => {
    const r = tabRect(i);
    const active = i === G.spotIdx;
    rr(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.fillStyle = active ? 'rgba(255,196,86,0.94)' : 'rgba(14,30,46,0.78)';
    ctx.fill();
    ctx.strokeStyle = active ? '#8a5a00' : 'rgba(255,214,150,0.5)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, r.x + r.w / 2, r.y + 21, 16.5,
      active ? '#4a2f00' : '#eaf4f8', 'center', '800', 'Verdana, sans-serif');
  });
}

function drawBaitBadge(ctx, G) {
  const bait = BAITS[G.baitIdx];
  const count = G.baitIdx === 0 ? '∞' : String(G.baitCounts[G.baitIdx]);
  panel(ctx, 16, H - 62, 252, 46, 0.8);
  text(ctx, `Bait: ${bait.name}  ×${count}`, 32, H - 38, 16.5, '#ffe9bd', 'left', '700', 'Verdana, sans-serif');
  text(ctx, RODS[G.rodIdx].name, 32, H - 84, 14, 'rgba(234,244,248,0.85)', 'left', '600', 'Verdana, sans-serif');
}

function drawPowerAndArc(ctx, G) {
  const { pts, landX } = castPreview(G);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  pts.forEach((p, i) => {
    ctx.globalAlpha = 0.35 + (i / pts.length) * 0.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, TAU); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Landing marker + distance.
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(landX, SURFACE + 3, 20, 6, 0, 0, TAU); ctx.stroke();
  text(ctx, `${Math.round((landX - 340) / 9)} m`, landX, SURFACE - 26, 18, '#ffd94d', 'center', '900', 'Verdana, sans-serif');
  // Power bar.
  const x = W / 2 - 260, y = H - 76, w = 520, h = 26;
  panel(ctx, x - 14, y - 34, w + 28, 78, 0.85);
  text(ctx, 'CAST POWER — release to throw!', W / 2, y - 16, 17, '#ffe9bd', 'center', '800', 'Verdana, sans-serif');
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd18a'); grad.addColorStop(0.65, '#ffd94d'); grad.addColorStop(1, '#ff7a4d');
  rr(ctx, x, y, w * G.power / 100, h, 8);
  ctx.fillStyle = grad; ctx.fill();
  text(ctx, `${Math.round(G.power)}%`, W / 2, y + h / 2 + 1, 17, '#12222f', 'center', '900', 'Verdana, sans-serif');
}

function drawTensionMeter(ctx, G) {
  const f = G.fight;
  const x = W / 2 - 300, y = H - 84, w = 600, h = 30;
  panel(ctx, x - 16, y - 44, w + 32, 96, 0.88);
  const surge = f.surgeState === 'surge';
  const tele = f.surgeState === 'telegraph';
  const title = surge ? '⚠ SURGE! LET GO!' : tele ? 'It is gathering strength…' : `Fighting: ${f.species.name}`;
  text(ctx, title, W / 2, y - 24, 20, surge ? '#ff8a70' : tele ? '#ffd94d' : '#ffe9bd', 'center', '900', 'Verdana, sans-serif');
  // Zones: slack | green | hot | danger.
  const zones = [[0, 18, '#5d7d8c'], [18, 78, '#58b368'], [78, 92, '#e8a33c'], [92, 100, '#e03a2e']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * a / 100, y, w * (b - a) / 100, h);
  }
  rr(ctx, x, y, w, h, 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Needle.
  const nx = x + w * clamp(f.tension, 0, 100) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 8, y - 20); ctx.lineTo(nx + 8, y - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, h + 8);
  text(ctx, 'SLACK', x + w * 0.09, y + h + 16, 13, '#a8c4d4', 'center', '800', 'Verdana, sans-serif');
  text(ctx, 'GREEN — HOLD TO REEL', x + w * 0.48, y + h + 16, 13, '#8fe0a0', 'center', '800', 'Verdana, sans-serif');
  text(ctx, 'SNAP!', x + w * 0.96, y + h + 16, 13, '#ff8a70', 'center', '800', 'Verdana, sans-serif');
  // Distance readout.
  text(ctx, `${Math.max(0, Math.round(f.distance))} m out`, x + w + 14, y + h / 2, 17, '#eaf4f8', 'left', '800', 'Verdana, sans-serif');
}

function drawPrompt(ctx, G) {
  let prompt = G.shotPrompt || '';
  if (prompt) { /* staged screenshot prompt wins */ }
  else if (G.mode === 'idle') prompt = 'Aim with mouse · HOLD Space / mouse to charge your cast';
  else if (G.mode === 'waiting') {
    prompt = G.bitePhase === 'take' ? 'NOW! STRIKE! (Space / click)'
      : G.visitor ? 'Wait for the take… nibbles are lies. (R = reel in)'
      : 'Watch the water… W/S sets depth · R reels in';
  } else if (G.mode === 'fighting') prompt = 'HOLD to reel · RELEASE to let it run';
  else if (G.mode === 'card') prompt = 'Click or press Space to keep fishing';
  if (!prompt || G.panel) return;
  const big = (G.bitePhase === 'take' && G.mode === 'waiting') || !!G.shotPrompt;
  const size = big ? 34 : 19;
  ctx.save();
  ctx.font = `900 ${size}px Verdana, sans-serif`;
  const wdt = ctx.measureText(prompt).width + 44;
  ctx.restore();
  const y = G.mode === 'fighting' ? H - 172 : H - 52;
  panel(ctx, W / 2 - wdt / 2, y - 24, wdt, 48, big ? 0.94 : 0.78);
  text(ctx, prompt, W / 2, y + 1, size, big ? '#ffd94d' : '#eaf4f8', 'center', '900', 'Verdana, sans-serif');
}

export function drawCatchCard(ctx, G) {
  const c = G.card;
  const sp = c.species;
  const cx = W / 2 + (G.cardOffsetX || 0);
  const x = cx - 300, y = 150, w = 600, h = 400;
  panel(ctx, x, y, w, h, 0.95);
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  rr(ctx, x, y, w, 10, 5); ctx.fill();
  text(ctx, c.isNew ? '★ NEW SPECIES! ★' : c.isRecord ? '★ PERSONAL RECORD! ★' : 'CAUGHT!',
    cx, y + 44, 30, RARITY_COLORS[sp.rarity], 'center', '900');
  // Fish portrait on a soft disc.
  const disc = ctx.createRadialGradient(cx, y + 168, 10, cx, y + 168, 150);
  disc.addColorStop(0, 'rgba(120,200,230,0.4)');
  disc.addColorStop(1, 'rgba(120,200,230,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(cx, y + 168, 150, 0, TAU); ctx.fill();
  drawFish(ctx, sp, cx, y + 168, Math.min(330, sp.len * 2.1), 1, G.time, { wagAmp: 0.7 });
  text(ctx, sp.name, cx, y + 282, 38, '#ffffff', 'center', '900');
  text(ctx, `${rarityLabel(sp.rarity)} · ${fmtWeight(c.kg)} · +${fmtCoins(c.value)} coins`,
    cx, y + 322, 23, '#ffd98a', 'center', '800', 'Verdana, sans-serif');
  text(ctx, sp.blurb, cx, y + 356, 18, 'rgba(234,244,248,0.85)', 'center', 'italic 600');
}

export function drawLogPanel(ctx, G) {
  const { x, y, w, h } = LOGP;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'THE LEDGER', x + w / 2, y + 34, 27, '#ffd98a', 'center', '900');
  const dex = dexProgress(G);
  text(ctx, `Species found: ${dex.found} / ${dex.total}   ·   Day ${G.day} value: ${fmtCoins(G.valueToday)} coins`,
    x + w / 2, y + 66, 16, '#bfe8c8', 'center', '700', 'Verdana, sans-serif');
  // Dex strip: silhouettes, lit when found.
  SPECIES.forEach((sp, i) => {
    const cx = x + 42 + (i % 6) * 66;
    const cy = y + 108 + Math.floor(i / 6) * 52;
    const found = sp.id in G.dex;
    drawFish(ctx, sp, cx, cy, 52, 1, 0, { alpha: found ? 1 : 0.22, wagAmp: 0 });
    if (found) text(ctx, fmtWeight(G.dex[sp.id]), cx, cy + 24, 11, '#ffd9a0', 'center', '700', 'Verdana, sans-serif');
  });
  text(ctx, 'Recent catches', x + 26, y + 226, 18, '#ffe9bd', 'left', '800');
  const rows = [...G.log].slice(-9).reverse();
  if (!rows.length) text(ctx, 'Nothing yet — the lake is waiting.', x + 26, y + 258, 16, 'rgba(234,244,248,0.7)', 'left', '600', 'Verdana, sans-serif');
  rows.forEach((e, i) => {
    const ry = y + 258 + i * 28;
    const sp = speciesById(e.speciesId);
    drawFish(ctx, sp, x + 52, ry, 44, 1, 0, { wagAmp: 0 });
    text(ctx, e.name, x + 92, ry, 16.5, RARITY_COLORS[e.rarity], 'left', '700', 'Verdana, sans-serif');
    text(ctx, fmtWeight(e.kg), x + 348, ry, 15.5, '#eaf4f8', 'right', '600', 'Verdana, sans-serif');
    text(ctx, `+${fmtCoins(e.value)}`, x + w - 24, ry, 15.5, '#ffd94d', 'right', '800', 'Verdana, sans-serif');
    if (e.isNew) text(ctx, 'NEW', x + 256, ry, 12, '#ffd94d', 'left', '900', 'Verdana, sans-serif');
  });
  text(ctx, 'L or click Ledger to close', x + w / 2, y + h - 22, 14, 'rgba(234,244,248,0.6)', 'center', '600', 'Verdana, sans-serif');
}

export function drawShopPanel(ctx, G) {
  const { x, y, w, h } = SHOP;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'TACKLE SHOP', x + w / 2, y + 38, 30, '#ffd98a', 'center', '900');
  text(ctx, `◉ ${fmtCoins(G.coins)} coins`, x + w / 2, y + 72, 20, '#ffd94d', 'center', '800', 'Verdana, sans-serif');
  text(ctx, 'BAIT  (click to buy & equip)', x + 28, y + 100, 16, '#bfe8c8', 'left', '800', 'Verdana, sans-serif');
  text(ctx, 'RODS  (farther casts, kinder tension)', x + 400, y + 100, 16, '#bfe8c8', 'left', '800', 'Verdana, sans-serif');
  BAITS.forEach((bait, i) => {
    const r = baitRowRect(i);
    const equipped = G.baitIdx === i;
    rr(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.fillStyle = equipped ? 'rgba(88,179,104,0.35)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = equipped ? '#8fe0a0' : 'rgba(255,214,150,0.35)';
    ctx.lineWidth = equipped ? 2.4 : 1.3;
    ctx.stroke();
    const owned = i === 0 ? '∞' : `×${G.baitCounts[i]}`;
    text(ctx, `${bait.name}  ${owned}`, r.x + 16, r.y + 18, 17.5, '#ffffff', 'left', '800', 'Verdana, sans-serif');
    text(ctx, bait.note, r.x + 16, r.y + 39, 13.5, 'rgba(234,244,248,0.75)', 'left', '600', 'Verdana, sans-serif');
    text(ctx, i === 0 ? 'FREE' : `${bait.price} ◉ /${bait.pack}`, r.x + r.w - 14, r.y + 20, 16,
      G.coins >= bait.price || i === 0 ? '#ffd94d' : '#ff8a70', 'right', '900', 'Verdana, sans-serif');
    if (equipped) text(ctx, 'EQUIPPED', r.x + r.w - 14, r.y + 40, 12, '#8fe0a0', 'right', '900', 'Verdana, sans-serif');
  });
  RODS.forEach((rod, i) => {
    const r = rodRowRect(i);
    const owned = i <= G.rodIdx;
    const equipped = i === G.rodIdx;
    rr(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.fillStyle = equipped ? 'rgba(88,179,104,0.35)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = equipped ? '#8fe0a0' : 'rgba(255,214,150,0.35)';
    ctx.lineWidth = equipped ? 2.4 : 1.3;
    ctx.stroke();
    // Rod swatch.
    ctx.strokeStyle = rod.color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x + 14, r.y + 40);
    ctx.quadraticCurveTo(r.x + 48, r.y + 8, r.x + 84, r.y + 16);
    ctx.stroke();
    text(ctx, rod.name, r.x + 96, r.y + 18, 17.5, '#ffffff', 'left', '800', 'Verdana, sans-serif');
    text(ctx, rod.note, r.x + 96, r.y + 39, 13.5, 'rgba(234,244,248,0.75)', 'left', '600', 'Verdana, sans-serif');
    text(ctx, owned ? (equipped ? 'IN HAND' : 'OWNED') : `${rod.price} ◉`, r.x + r.w - 14, r.y + 20, 16,
      owned ? '#8fe0a0' : G.coins >= rod.price ? '#ffd94d' : '#ff8a70', 'right', '900', 'Verdana, sans-serif');
  });
  // Quests strip.
  const qy = y + 392;
  text(ctx, 'TODAY’S QUESTS', x + 28, qy, 16, '#ffd98a', 'left', '800', 'Verdana, sans-serif');
  G.quests.forEach((q, i) => {
    const qx = x + 28 + i * 242;
    rr(ctx, qx, qy + 16, 230, 76, 11);
    ctx.fillStyle = q.done ? 'rgba(88,179,104,0.3)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = q.done ? '#8fe0a0' : 'rgba(255,214,150,0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, q.done ? '✓ ' + q.text : q.text, qx + 14, qy + 40, 15, '#ffffff', 'left', '700', 'Verdana, sans-serif');
    const frac = clamp(q.progress / q.goal, 0, 1);
    rr(ctx, qx + 14, qy + 54, 202, 12, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    rr(ctx, qx + 14, qy + 54, 202 * frac, 12, 6);
    ctx.fillStyle = '#ffd94d'; ctx.fill();
    text(ctx, `${Math.min(q.progress, q.goal)}/${q.goal} · +${q.reward}◉`, qx + 216, qy + 82, 13.5, '#ffd9a0', 'right', '800', 'Verdana, sans-serif');
  });
  text(ctx, 'B or click Shop to close', x + w / 2, y + h - 20, 14, 'rgba(234,244,248,0.6)', 'center', '600', 'Verdana, sans-serif');
}
