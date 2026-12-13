// Above the waterline: sky gradient, sun/moon arc, clouds, hills, trees,
// the dock and the fisher with a bending rod.
import { W, H, SURFACE, DOCK_X, DOCK_Y, FISHER_X, TAU, clamp, lerp, makeRng, paletteAt } from './config.js';
import { SPOTS } from './spots.js';
import { RODS, rodTip } from './state.js';

export function drawSky(ctx, G) {
  const pal = paletteAt(G.dayT);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.62, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE + 2);

  // Stars fade in toward night.
  const starA = clamp((G.dayT - 0.82) / 0.18, 0, 1);
  if (starA > 0.02) {
    const rng = makeRng(777);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = rng() * W, y = rng() * SURFACE * 0.75;
      ctx.globalAlpha = starA * (0.35 + rng() * 0.65) * (0.7 + 0.3 * Math.sin(G.time * 2 + i));
      ctx.beginPath(); ctx.arc(x, y, 1 + rng() * 1.4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun travels an arc; the moon takes over late.
  const sunT = clamp(G.dayT / 0.92, 0, 1);
  const sunX = lerp(150, W - 170, sunT);
  const sunY = SURFACE - 26 - Math.sin(sunT * Math.PI) * 196;
  if (G.dayT < 0.94) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, pal.sun);
    glow.addColorStop(0.25, 'rgba(255,210,130,0.45)');
    glow.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, TAU); ctx.fill();
  }
  if (G.dayT > 0.8) {
    const mT = clamp((G.dayT - 0.8) / 0.2, 0, 1);
    const mx = lerp(W - 260, W - 420, mT), my = lerp(SURFACE - 40, 92, mT);
    const glow = ctx.createRadialGradient(mx, my, 6, mx, my, 90);
    glow.addColorStop(0, 'rgba(240,240,220,0.8)');
    glow.addColorStop(1, 'rgba(240,240,220,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 95, my - 95, 190, 190);
    ctx.fillStyle = '#f4f0d8';
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(mx + 11, my - 6, 20, 0, TAU); ctx.fill();
  }

  drawClouds(ctx, G, pal);
  drawHills(ctx, G, pal);
  drawBirds(ctx, G);
}

function drawClouds(ctx, G, pal) {
  ctx.save();
  for (const c of G.clouds) {
    ctx.globalAlpha = c.alpha * (0.45 + pal.glow * 0.55);
    ctx.fillStyle = G.dayT > 0.8 ? '#8d97bd' : '#ffffff';
    for (const [dx, dy, r] of c.puffs) {
      ctx.beginPath();
      ctx.ellipse(c.x + dx * c.s, c.y + dy * c.s, r * c.s, r * c.s * 0.55, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawHills(ctx, G, pal) {
  const spot = SPOTS[G.spotIdx];
  const rng = makeRng(spot.hillSeed * 131);
  // Far ridge.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, SURFACE - 46 - Math.sin(x * 0.004 + spot.hillSeed) * 34 - rng() * 14);
  }
  ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();
  // Near shore with pines.
  ctx.fillStyle = pal.hill2;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 64) {
    ctx.lineTo(x, SURFACE - 14 - Math.sin(x * 0.006 + spot.hillSeed * 2) * 15 - rng() * 7);
  }
  ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();
  const treeRng = makeRng(spot.hillSeed * 977);
  for (let i = 0; i < spot.treeCount + 9; i++) {
    const x = 330 + treeRng() * (W - 360);
    const baseY = SURFACE - 12 - Math.sin(x * 0.006 + spot.hillSeed * 2) * 15;
    const s = 0.7 + treeRng() * 0.9;
    drawPine(ctx, x, baseY, s, pal.hill2);
  }
  // A couple of pines behind the dock too.
  drawPine(ctx, 52, SURFACE - 8, 1.5, pal.hill2);
  drawPine(ctx, 118, SURFACE - 4, 1.1, pal.hill2);
}
function drawPine(ctx, x, baseY, s, color) {
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(x - 2.5 * s, baseY - 16 * s, 5 * s, 16 * s);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const wdt = (30 - i * 7) * s, y = baseY - 12 * s - i * 17 * s;
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, y);
    ctx.lineTo(x + wdt / 2, y);
    ctx.lineTo(x, y - 26 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawBirds(ctx, G) {
  ctx.strokeStyle = 'rgba(30,40,60,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const b of G.birds) {
    const flap = Math.sin(G.time * 9 + b.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(b.x - 11, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 11, b.y + flap);
    ctx.stroke();
  }
}

export function drawDockAndFisher(ctx, G) {
  const pal = paletteAt(G.dayT);
  // Dock posts + planks.
  ctx.fillStyle = '#5d4230';
  for (const px of [36, 128, 220, 278]) ctx.fillRect(px, DOCK_Y, 13, 120);
  ctx.fillStyle = '#7a5a3e';
  ctx.fillRect(0, DOCK_Y - 10, DOCK_X + 14, 13);
  ctx.strokeStyle = 'rgba(40,26,16,0.55)';
  ctx.lineWidth = 2;
  for (let x = 22; x < DOCK_X + 10; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, DOCK_Y - 10); ctx.lineTo(x, DOCK_Y + 3); ctx.stroke();
  }
  // Tackle box + bucket with the day's catch.
  ctx.fillStyle = '#b5452f';
  ctx.fillRect(96, DOCK_Y - 34, 52, 24);
  ctx.fillStyle = '#8f3524';
  ctx.fillRect(96, DOCK_Y - 40, 52, 8);
  ctx.fillStyle = '#5d7d8c';
  ctx.beginPath();
  ctx.moveTo(258, DOCK_Y - 30); ctx.lineTo(290, DOCK_Y - 30);
  ctx.lineTo(286, DOCK_Y - 8); ctx.lineTo(262, DOCK_Y - 8);
  ctx.closePath(); ctx.fill();
  if (G.catchesToday > 0) {
    ctx.fillStyle = '#c9d6dd';
    ctx.beginPath();
    ctx.ellipse(274, DOCK_Y - 32, 13, 5, 0.4, 0, TAU);
    ctx.fill();
  }
  // Lantern that glows at dusk/night.
  const lampGlow = clamp((G.dayT - 0.72) / 0.2, 0, 1);
  ctx.fillStyle = '#3c4048';
  ctx.fillRect(24, DOCK_Y - 66, 5, 56);
  ctx.fillRect(16, DOCK_Y - 84, 21, 22);
  ctx.fillStyle = lampGlow > 0.05 ? '#ffd98a' : '#9db4bd';
  ctx.fillRect(19, DOCK_Y - 81, 15, 16);
  if (lampGlow > 0.05) {
    const g = ctx.createRadialGradient(26, DOCK_Y - 73, 4, 26, DOCK_Y - 73, 90);
    g.addColorStop(0, `rgba(255,205,110,${0.5 * lampGlow})`);
    g.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-70, DOCK_Y - 170, 200, 200);
  }

  drawFisher(ctx, G, pal);
}

function drawFisher(ctx, G, pal) {
  const lean = G.fisherLean;
  const hipX = FISHER_X, hipY = DOCK_Y - 52;
  const shX = hipX + 8 + lean * 16, shY = hipY - 52;
  const headX = shX + 5 + lean * 8, headY = shY - 24;
  ctx.lineCap = 'round';
  // Legs + boots.
  ctx.strokeStyle = '#3e4a5a';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX - 12, DOCK_Y - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX + 20, DOCK_Y - 12); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(hipX - 24, DOCK_Y - 16, 24, 8);
  ctx.fillRect(hipX + 12, DOCK_Y - 16, 26, 8);
  // Coat body.
  ctx.strokeStyle = '#2e6f6a';
  ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(hipX, hipY + 4); ctx.lineTo(shX, shY); ctx.stroke();
  ctx.strokeStyle = '#265c57';
  ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(hipX, hipY + 4); ctx.lineTo(hipX + (shX - hipX) * 0.4, hipY - 18); ctx.stroke();
  // Scarf.
  ctx.strokeStyle = '#d98a3c';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(shX - 8, shY - 6); ctx.lineTo(shX + 12, shY - 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shX - 6, shY - 2);
  ctx.quadraticCurveTo(shX - 20, shY + 16 + Math.sin(G.time * 2.2) * 3, shX - 15, shY + 34);
  ctx.stroke();
  // Head + beanie.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b5452f';
  ctx.beginPath(); ctx.arc(headX, headY - 4, 15.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(headX - 16, headY - 9, 32, 7);
  ctx.beginPath(); ctx.arc(headX, headY - 20, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#24303c';
  ctx.beginPath(); ctx.arc(headX + 8, headY + 1, 2.2, 0, TAU); ctx.fill();
  // Arms to the rod butt.
  const tip = rodTip(G);
  ctx.strokeStyle = '#2e6f6a';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shX, shY + 4); ctx.lineTo(tip.buttX - 6, tip.buttY + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shX - 4, shY + 8); ctx.lineTo(tip.buttX - 22, tip.buttY + 20); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(tip.buttX - 6, tip.buttY + 8, 6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(tip.buttX - 22, tip.buttY + 20, 6, 0, TAU); ctx.fill();

  // Rod: butt -> mid -> tip, bending with G.rodBend.
  const rod = RODS[G.rodIdx];
  ctx.strokeStyle = rod.color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(tip.buttX - 30, tip.buttY + 26);
  ctx.quadraticCurveTo(tip.midX, tip.midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.buttX - 30, tip.buttY + 24);
  ctx.quadraticCurveTo(tip.midX, tip.midY - 2, tip.x, tip.y - 1);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(tip.buttX - 14, tip.buttY + 24, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7d838c';
  ctx.beginPath(); ctx.arc(tip.buttX - 14, tip.buttY + 24, 3.5, 0, TAU); ctx.fill();
  void pal; void H;
}
