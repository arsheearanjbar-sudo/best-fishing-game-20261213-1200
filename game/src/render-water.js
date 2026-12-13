// Below (and on) the waterline: the cross-section lake, plants, rocks,
// lily pads, reeds, all fish, bobber, hook, line, rings and particles.
import { W, H, SURFACE, TAU, clamp, makeRng, paletteAt, text } from './config.js';
import { SPOTS } from './spots.js';
import { rodTip } from './state.js';
import { drawFish } from './render-fish.js';
import { hookPos } from './cast-and-bite.js';
import { tensionZone } from './fight.js';

export function drawWater(ctx, G) {
  const pal = paletteAt(G.dayT);
  const spot = SPOTS[G.spotIdx];
  const grad = ctx.createLinearGradient(0, SURFACE, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);
  ctx.fillStyle = spot.waterTint;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  drawLightRays(ctx, G, pal);
  drawBed(ctx, G, spot);
  drawPlants(ctx, G, spot);

  // Ambient fish (dimmer, behind the action).
  for (const f of G.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.len, f.dir, G.time, { alpha: 0.82, phase: f.phase });
  }
  // The visitor inspecting the bait.
  if (G.visitor && G.mode === 'waiting') {
    const v = G.visitor;
    const excited = G.bitePhase === 'take';
    drawFish(ctx, v.species, v.x, v.y, v.len, v.dir, G.time,
      { phase: v.phase, wagAmp: excited ? 1.8 : 1 });
    if (excited) {
      const bobY = SURFACE - 44 + Math.sin(G.time * 14) * 3;
      ctx.fillStyle = '#ffcf3c';
      ctx.beginPath(); ctx.arc(G.bobber.x, bobY, 19, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, '!', G.bobber.x, bobY + 1, 30, '#5a3a00', 'center', '900');
    }
  }
  // The hooked fish.
  if (G.fight) {
    const f = G.fight;
    const telegraph = f.surgeState === 'telegraph';
    const flash = telegraph && Math.sin(G.time * 26) > 0.2;
    const angle = f.jumpT >= 0 ? Math.cos(Math.min(1, f.jumpT) * Math.PI) * -0.85 : Math.sin(G.time * 3) * 0.08;
    drawFish(ctx, f.species, f.x, f.y, f.len, f.dir, G.time,
      { flash, angle, wagAmp: f.surgeState === 'surge' ? 2.1 : 1.25 });
  }

  drawLineAndBobber(ctx, G);
  drawSurface(ctx, G, pal, spot);
  drawRingsAndParticles(ctx, G);
  if (G.weather === 'rain') drawRain(ctx, G);
}

function drawLightRays(ctx, G, pal) {
  if (pal.glow < 0.3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(G.time * 0.24 + i * 1.7) * 26;
    const grad = ctx.createLinearGradient(x, SURFACE, x + 90, SURFACE + 330);
    grad.addColorStop(0, `rgba(255,246,200,${0.13 * pal.glow})`);
    grad.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE); ctx.lineTo(x + 56, SURFACE);
    ctx.lineTo(x + 150, SURFACE + 340); ctx.lineTo(x + 70, SURFACE + 340);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBed(ctx, G, spot) {
  const rng = makeRng(spot.hillSeed * 31);
  ctx.fillStyle = G.dayT > 0.85 ? '#24343e' : '#4d5f4a';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 56) {
    ctx.lineTo(x, spot.bedY + Math.sin(x * 0.01 + spot.hillSeed) * 9 + rng() * 6);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  // Sand patches.
  ctx.fillStyle = 'rgba(216,198,150,0.35)';
  for (let i = 0; i < 6; i++) {
    const x = 360 + rng() * (W - 420);
    ctx.beginPath();
    ctx.ellipse(x, spot.bedY + 22 + rng() * 26, 46 + rng() * 60, 9, 0, 0, TAU);
    ctx.fill();
  }
  // Rocks.
  for (let i = 0; i < spot.rockCount; i++) {
    const x = 350 + rng() * (W - 400);
    const s = 16 + rng() * 34;
    const y = spot.bedY + 8 + rng() * 18;
    ctx.fillStyle = '#5c666e';
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x - s * 0.5, y - s * 0.72);
    ctx.lineTo(x + s * 0.25, y - s * 0.9);
    ctx.lineTo(x + s, y - s * 0.3);
    ctx.lineTo(x + s * 0.8, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y - s * 0.72);
    ctx.lineTo(x + s * 0.25, y - s * 0.9);
    ctx.lineTo(x + s * 0.1, y - s * 0.4);
    ctx.lineTo(x - s * 0.3, y - s * 0.35);
    ctx.closePath(); ctx.fill();
  }
  // A sunken log at the deep drop.
  if (spot.id === 'deep') {
    ctx.save();
    ctx.translate(980, spot.bedY + 16);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(-120, -13, 240, 26);
    ctx.fillStyle = '#6d5138';
    ctx.beginPath(); ctx.ellipse(120, 0, 12, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(120, 0, 7, 8, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

function drawPlants(ctx, G, spot) {
  const rng = makeRng(spot.hillSeed * 57);
  // Kelp / weed strands swaying.
  for (let i = 0; i < spot.plantCount; i++) {
    const x = 340 + rng() * (W - 380);
    const hgt = 60 + rng() * 150;
    const sway = Math.sin(G.time * 1.1 + i * 1.3) * 12;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(70,150,95,0.85)' : 'rgba(46,120,80,0.85)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, spot.bedY + 14);
    ctx.bezierCurveTo(x + sway * 0.4, spot.bedY - hgt * 0.4,
      x - sway * 0.5, spot.bedY - hgt * 0.75, x + sway, spot.bedY - hgt);
    ctx.stroke();
    ctx.fillStyle = 'rgba(90,170,110,0.8)';
    for (let j = 1; j <= 3; j++) {
      const ly = spot.bedY - (hgt * j) / 3.4;
      ctx.beginPath();
      ctx.ellipse(x + sway * (j / 3) + (j % 2 ? 9 : -9), ly, 11, 4.5, j % 2 ? 0.6 : -0.6, 0, TAU);
      ctx.fill();
    }
  }
  // Reeds rising through the surface (drawn again above water in surface pass).
  void rng;
}

export function drawReedsAndPads(ctx, G) {
  const spot = SPOTS[G.spotIdx];
  const rng = makeRng(spot.hillSeed * 57);
  // Consume the same sequence drawPlants used so reeds sit stably.
  for (let i = 0; i < spot.plantCount; i++) { rng(); rng(); }
  // Reeds.
  for (let i = 0; i < spot.reedDensity; i++) {
    const x = 330 + rng() * (W - 370);
    const hgt = 44 + rng() * 66;
    const sway = Math.sin(G.time * 1.4 + i * 0.9) * (G.weather === 'wind' ? 9 : 4);
    ctx.strokeStyle = '#4d7d45';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, SURFACE + 26);
    ctx.quadraticCurveTo(x + sway * 0.5, SURFACE - hgt * 0.5, x + sway, SURFACE - hgt);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = '#6d4a2a';
      ctx.beginPath();
      ctx.ellipse(x + sway, SURFACE - hgt + 8, 4.5, 13, sway * 0.02, 0, TAU);
      ctx.fill();
    }
  }
  // Lily pads with the odd flower.
  for (let i = 0; i < spot.lilyCount; i++) {
    const x = 360 + rng() * (W - 420);
    const y = SURFACE + 3 + Math.sin(G.time * 1.6 + i * 2.1) * 2.2;
    const r = 20 + rng() * 22;
    ctx.fillStyle = i % 4 === 0 ? '#3f8a52' : '#357a47';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.34, 0, 0.35, TAU - 0.35);
    ctx.lineTo(x, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,35,0.5)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (i % 5 === 2) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * TAU + G.time * 0.05;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 6, y - 5 + Math.sin(a) * 2.4, 6.5, 3.6, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x, y - 5, 3.4, 0, TAU); ctx.fill();
    }
  }
}

function drawSurface(ctx, G, pal, spot) {
  void spot;
  // Sun glitter path.
  const sunT = clamp(G.dayT / 0.92, 0, 1);
  const sunX = 150 + (W - 320) * sunT;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const y = SURFACE + 6 + i * 7;
    const spread = 26 + i * 7;
    const x = sunX + Math.sin(G.time * 2.4 + i * 2.7) * spread * 0.5;
    ctx.fillStyle = `rgba(255,225,160,${0.16 * pal.glow * (1 - i / 30)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, spread * (0.35 + 0.2 * Math.sin(G.time * 3 + i)), 2.2, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // Wavy waterline.
  ctx.strokeStyle = 'rgba(235,250,255,0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.03 + G.time * 2.1) * 2.4
      + Math.sin(x * 0.011 - G.time * 1.3) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  drawReedsAndPads(ctx, G);
}

function drawLineAndBobber(ctx, G) {
  const tip = rodTip(G);
  const b = G.bobber;
  if (G.fight) {
    const f = G.fight;
    const zone = tensionZone(f.tension);
    const colors = { slack: 'rgba(200,220,235,0.55)', green: 'rgba(240,250,255,0.95)',
      hot: '#ffb03c', danger: '#ff5040' };
    ctx.strokeStyle = colors[zone];
    ctx.lineWidth = 1.6 + f.tension / 42;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = zone === 'slack' ? 46 : 6;
    ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.min(tip.y, f.y) + sag, f.x + f.dir * f.len * 0.5, f.y);
    ctx.stroke();
    return;
  }
  if (!b) return;
  // Line from rod tip to bobber.
  ctx.strokeStyle = 'rgba(240,250,255,0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (b.landed) {
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, SURFACE) + 34, b.x, SURFACE - 6 - b.dip * 0.4);
  } else {
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  if (b.landed) {
    const hook = hookPos(G);
    // Leader down to the hook.
    ctx.strokeStyle = 'rgba(230,245,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(b.x, SURFACE + 2);
    ctx.quadraticCurveTo(b.x + 8, (SURFACE + hook.y) / 2, hook.x, hook.y);
    ctx.stroke();
    // Bait + hook glint.
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath(); ctx.ellipse(hook.x, hook.y, 7, 4.5, 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#dfe6ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hook.x + 2, hook.y + 6, 5, -0.4, Math.PI * 1.25);
    ctx.stroke();
    // Depth guide ticks.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 1; i <= 4; i++) {
      const y = SURFACE + 34 + (i / 4) * (SPOTS[G.spotIdx].bedY - SURFACE - 70);
      ctx.fillRect(b.x + 16, y, i === Math.round(b.targetDepth01 * 4) ? 14 : 8, 2);
    }
  }
  // Bobber: red top, white belly.
  const by = b.landed ? SURFACE - 4 + Math.sin(G.time * 2.6) * 2.4 + b.dip : b.y;
  ctx.save();
  ctx.translate(b.x, by);
  ctx.rotate(b.landed ? Math.sin(G.time * 2.2) * 0.14 : clamp(b.vx * 0.0006, -0.4, 0.4));
  ctx.fillStyle = '#f4f6f4';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e03a2e';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, TAU); ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 10);
  ctx.fillStyle = '#ffcf3c';
  ctx.beginPath(); ctx.arc(0, -20, 3.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.stroke();
  ctx.restore();
}

function drawRingsAndParticles(ctx, G) {
  for (const r of G.rings) {
    ctx.strokeStyle = `rgba(235,250,255,${clamp(r.alpha, 0, 1)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, TAU);
    ctx.stroke();
  }
  for (const p of G.particles) {
    const a = clamp(1 - p.age / p.life, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    if (p.bubble) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, G) {
  ctx.strokeStyle = 'rgba(200,225,245,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const d of G.rainDrops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 4, d.y + 15);
  }
  ctx.stroke();
}
