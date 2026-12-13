// Title, pause and end-of-day summary screens, drawn over the live lake.
import { W, H, TAU, panel, text, fmtCoins, fmtWeight } from './config.js';
import { drawFish } from './render-fish.js';
import { speciesById } from './species.js';
import { dexProgress } from './economy.js';

export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(8,18,32,0.42)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 390, y = 92, w = 780, h = 520;
  panel(ctx, x, y, w, h, 0.93);
  text(ctx, 'MOONLIT LEDGER', W / 2, y + 62, 58, '#ffd98a', 'center', '900');
  text(ctx, 'A dawn-to-dusk fishing ledger — every catch counted.', W / 2, y + 108, 20, '#cfe4ee', 'center', 'italic 600');
  const aurum = speciesById('aurum');
  drawFish(ctx, aurum, W / 2, y + 182, 250, 1, G.time, { wagAmp: 0.8 });
  const lines = [
    ['CAST', 'Aim with mouse. HOLD Space / mouse to charge, release to throw.'],
    ['READ THE BITE', 'Fish nibble first — those dips are lies. Strike on the big dip + “!”'],
    ['FIGHT', 'HOLD to reel, RELEASE when it surges. Keep tension in the green.'],
    ['EXPLORE', 'Keys 1/2/3 switch spots. W/S hook depth. Dawn, dusk & night differ.'],
    ['LEDGER', 'L opens your catch log · B opens the shop · better bait, rarer fish.'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 268 + i * 38;
    text(ctx, head, x + 52, ly, 17, '#ffd94d', 'left', '900', 'Verdana, sans-serif');
    text(ctx, body, x + 192, ly, 16.5, '#eaf4f8', 'left', '600', 'Verdana, sans-serif');
  });
  const pulse = 0.75 + Math.sin(G.time * 3.2) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to start Day ' + G.day, W / 2, y + h - 34, 23, '#8fe0a0', 'center', '900', 'Verdana, sans-serif');
  ctx.restore();
}

export function drawPause(ctx, G) {
  ctx.fillStyle = 'rgba(8,18,32,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 260, 220, 520, 280, 0.95);
  text(ctx, 'PAUSED', W / 2, 282, 42, '#ffd98a', 'center', '900');
  text(ctx, 'The lake holds its breath.', W / 2, 326, 19, '#cfe4ee', 'center', 'italic 600');
  const rows = [
    'Hold Space / mouse — charge cast, then reel',
    'Space / click on the “!” — strike',
    'W / S or wheel — hook depth',
    '1 / 2 / 3 — fishing spots    R — reel in',
    'L — ledger    B — shop    M — mute',
  ];
  rows.forEach((r, i) => text(ctx, r, W / 2, 368 + i * 28, 17, '#eaf4f8', 'center', '600', 'Verdana, sans-serif'));
  void G;
}

export function drawSummary(ctx, G) {
  ctx.fillStyle = 'rgba(6,12,26,0.6)';
  ctx.fillRect(0, 0, W, H);
  const s = G.summary || {};
  const x = W / 2 - 340, y = 110, w = 680, h = 500;
  panel(ctx, x, y, w, h, 0.96);
  text(ctx, `DAY ${s.day} — LEDGER CLOSED`, W / 2, y + 54, 36, '#ffd98a', 'center', '900');
  text(ctx, 'Night settles over the lake. The book is balanced.', W / 2, y + 94, 18, '#cfe4ee', 'center', 'italic 600');
  const stats = [
    ['Fish caught', String(s.catches ?? 0)],
    ['Day’s worth', fmtCoins(s.value ?? 0) + ' coins'],
    ['Coin purse', fmtCoins(G.coins) + ' coins'],
    ['Species in ledger', `${dexProgress(G).found} / 12`],
  ];
  stats.forEach(([k, v], i) => {
    const ly = y + 150 + i * 42;
    text(ctx, k, x + 90, ly, 21, '#cfe4ee', 'left', '600', 'Verdana, sans-serif');
    text(ctx, v, x + w - 90, ly, 23, '#ffd94d', 'right', '900', 'Verdana, sans-serif');
  });
  if (s.best) {
    const sp = speciesById(s.best.speciesId);
    text(ctx, 'Best catch of the day', W / 2, y + 338, 18, '#bfe8c8', 'center', '800', 'Verdana, sans-serif');
    drawFish(ctx, sp, W / 2 - 130, y + 386, 150, 1, G.time, { wagAmp: 0.6 });
    text(ctx, sp.name, W / 2 + 30, y + 372, 26, '#ffffff', 'left', '900');
    text(ctx, `${fmtWeight(s.best.kg)} · ${fmtCoins(s.best.value)} coins`, W / 2 + 30, y + 404, 19, '#ffd9a0', 'left', '700', 'Verdana, sans-serif');
  } else {
    text(ctx, 'No fish today. Tomorrow the lake owes you one.', W / 2, y + 372, 20, '#cfe4ee', 'center', 'italic 600');
  }
  const pulse = 0.75 + Math.sin(G.time * 3.2) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, `Click or press Enter for Day ${(s.day ?? G.day) + 1} — gear & ledger kept`, W / 2, y + h - 36, 20, '#8fe0a0', 'center', '900', 'Verdana, sans-serif');
  ctx.restore();
  void TAU;
}
