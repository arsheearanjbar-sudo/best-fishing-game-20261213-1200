// Moonlit Ledger — entry point. Owns the loop, the day clock, weather,
// ambient life and input routing; gameplay lives in its own modules.
import { W, H, SURFACE, DAY_SECONDS, clamp, rand, phaseName } from './config.js';
import { createState, loadGame, saveGame, say, rodTip } from './state.js';
import { SPOTS } from './spots.js';
import { attachInput } from './input.js';
import { ensureAudio, setMuted, sfx } from './audio.js';
import { seedAmbient, updateAmbient } from './fish-ai.js';
import { beginCharge, updateCharge, releaseCast, updateBobberFlight, updateBite, attemptHook, reelIn, adjustDepth } from './cast-and-bite.js';
import { updateFight } from './fight.js';
import { rollQuests, buyBait, buyRod } from './economy.js';
import { drawSky, drawDockAndFisher } from './render-sky.js';
import { drawWater } from './render-water.js';
import { drawHud, hitRegions } from './render-hud.js';
import { drawTitle, drawPause, drawSummary } from './screens.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get('seed') || '', 10);
const G = createState(Number.isFinite(seedParam) ? seedParam : 987654321);
loadGame(G);
rollQuests(G);
seedAmbient(G);
initSkyLife();

const shotName = params.get('shot');
if (shotName) applyShot(G, shotName, Number.isFinite(seedParam) ? seedParam : undefined);

function initSkyLife() {
  G.clouds = [];
  for (let i = 0; i < 7; i++) {
    const puffs = [];
    for (let j = 0; j < 5; j++) puffs.push([(j - 2) * 34 + rand(G.rng, -8, 8), rand(G.rng, -8, 8), rand(G.rng, 24, 44)]);
    G.clouds.push({ x: rand(G.rng, 0, W), y: rand(G.rng, 36, 150), s: rand(G.rng, 0.7, 1.5), alpha: rand(G.rng, 0.5, 0.9), puffs, speed: rand(G.rng, 4, 11) });
  }
  G.birds = [];
  G.rainDrops = [];
}

// ---------- actions ----------
function startDay() {
  G.mode = 'idle';
  G.panel = null;
  say(G, `Day ${G.day} at ${SPOTS[G.spotIdx].name}. ${SPOTS[G.spotIdx].tagline}`, 3.4);
}
function nextDay() {
  G.day += 1;
  G.dayT = 0.04;
  G.catchesToday = 0;
  G.valueToday = 0;
  G.bestToday = null;
  G.weather = 'clear';
  G.weatherTimer = 50;
  rollQuests(G);
  seedAmbient(G);
  saveGame(G);
  startDay();
}
function endDay() {
  G.summary = { day: G.day, catches: G.catchesToday, value: G.valueToday, best: G.bestToday };
  G.mode = 'summary';
  G.bobber = null;
  G.visitor = null;
  G.fight = null;
  G.panel = null;
  saveGame(G);
}
function switchSpot(idx) {
  if (idx === G.spotIdx || G.mode === 'fighting' || G.mode === 'charging') return;
  if (G.mode === 'waiting' || G.mode === 'flying') reelIn(G);
  G.spotIdx = idx;
  seedAmbient(G);
  sfx.click();
  say(G, `${SPOTS[idx].name} — ${SPOTS[idx].tagline}`, 2.8);
}
function togglePanel(name) {
  G.panel = G.panel === name ? null : name;
  sfx.click();
}
function dismissCard() {
  if (G.cardTimer < 0.55) return;
  G.card = null;
  G.mode = 'idle';
  say(G, 'Back to it. The ledger grows.', 1.6);
}

function press(x, y, fromKey = false) {
  ensureAudio(G);
  if (G.shot) return;
  if (G.mode === 'title') { startDay(); return; }
  if (G.mode === 'summary') { nextDay(); return; }
  if (!fromKey && G.mode !== 'fighting' && G.mode !== 'charging') {
    for (const r of hitRegions(G)) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        handleRegion(r);
        return;
      }
    }
  }
  if (G.paused || G.panel) return;
  if (G.mode === 'idle') beginCharge(G);
  else if (G.mode === 'waiting') { attemptHook(G); G.reeling = true; }
  else if (G.mode === 'fighting') G.reeling = true;
  else if (G.mode === 'card') dismissCard();
}
function release() {
  if (G.shot) return;
  if (G.mode === 'charging') releaseCast(G);
  G.reeling = false;
}
function handleRegion(r) {
  if (r.action === 'tab') switchSpot(r.index);
  else if (r.action === 'log') togglePanel('log');
  else if (r.action === 'shop') togglePanel('shop');
  else if (r.action === 'pause') { G.paused = !G.paused; sfx.click(); }
  else if (r.action === 'mute') { G.muted = !G.muted; setMuted(G); saveGame(G); }
  else if (r.action === 'bait') buyBait(G, r.index);
  else if (r.action === 'rod') buyRod(G, r.index);
}

const input = attachInput(canvas, {
  onMove(x, y) {
    if (G.mode === 'idle' || G.mode === 'charging') {
      const tip = rodTip(G);
      const ang = Math.atan2(y - tip.y, Math.max(40, x - tip.x));
      G.aimAngle = clamp(ang, -1.28, -0.16);
    }
  },
  onPress(x, y) { press(x, y); },
  onRelease() { release(); },
  onWheel(dir) { adjustDepth(G, dir * 0.09); },
  onKey(k, down) {
    if (G.shot) return;
    if (k === ' ') { if (down) press(input.mouseX, input.mouseY, true); else release(); return; }
    if (!down) return;
    ensureAudio(G);
    if (k === 'enter' && G.mode === 'title') startDay();
    else if (k === 'enter' && G.mode === 'summary') nextDay();
    else if (k === '1' || k === '2' || k === '3') switchSpot(Number(k) - 1);
    else if (k === 'l') togglePanel('log');
    else if (k === 'b') togglePanel('shop');
    else if (k === 'p' || k === 'escape') { if (G.panel) G.panel = null; else G.paused = !G.paused; }
    else if (k === 'm') { G.muted = !G.muted; setMuted(G); saveGame(G); }
    else if (k === 'r') reelIn(G);
    else if (k === 'w' || k === 'arrowup') adjustDepth(G, -0.09);
    else if (k === 's' || k === 'arrowdown') adjustDepth(G, 0.09);
  },
});

// ---------- simulation ----------
function update(dt) {
  G.time += dt;
  // Day clock (frozen on title/summary so the scene stays composed).
  if (G.mode !== 'title' && G.mode !== 'summary' && G.mode !== 'card') {
    G.dayT += dt / DAY_SECONDS;
    if (G.dayT >= 1) { G.dayT = 1; endDay(); return; }
  }
  updateWeather(dt);
  updateSkyLife(dt);
  updateAmbient(G, dt);
  updateFx(dt);
  G.shake = Math.max(0, G.shake - dt * 14);
  G.hookFlash = Math.max(0, G.hookFlash - dt);

  const leanTarget = G.mode === 'fighting' ? 0.55 : G.mode === 'charging' ? -0.25 : 0.08;
  G.fisherLean += (leanTarget - G.fisherLean) * Math.min(1, dt * 5);
  if (G.mode === 'idle' || G.mode === 'waiting' || G.mode === 'title') {
    G.rodBend += (0.08 - G.rodBend) * Math.min(1, dt * 4);
  }
  if (input.keys.has('a')) G.aimAngle = clamp(G.aimAngle - dt * 0.7, -1.28, -0.16);
  if (input.keys.has('d')) G.aimAngle = clamp(G.aimAngle + dt * 0.7, -1.28, -0.16);
  if (input.keys.has('w')) adjustDepth(G, -dt * 0.55);
  if (input.keys.has('s')) adjustDepth(G, dt * 0.55);

  if (G.mode === 'charging') updateCharge(G, dt);
  else if (G.mode === 'flying') updateBobberFlight(G, dt);
  else if (G.mode === 'waiting') updateBite(G, dt);
  else if (G.mode === 'fighting') updateFight(G, dt);
  else if (G.mode === 'card') G.cardTimer += dt;
}

function updateWeather(dt) {
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    const roll = G.rng();
    G.weather = roll < 0.62 ? 'clear' : roll < 0.82 ? 'rain' : 'wind';
    G.weatherTimer = rand(G.rng, 34, 62);
    if (G.mode !== 'title') {
      if (G.weather === 'rain') say(G, 'Rain stipples the lake. Fish rise to feed.', 2.6);
      else if (G.weather === 'wind') say(G, 'A wind picks up — casts will drift.', 2.6);
    }
  }
  if (G.weather === 'rain') {
    while (G.rainDrops.length < 130) {
      G.rainDrops.push({ x: G.rng() * (W + 60), y: G.rng() * SURFACE, speed: rand(G.rng, 420, 620) });
    }
    for (const d of G.rainDrops) {
      d.y += d.speed * dt;
      d.x -= 60 * dt;
      if (d.y > SURFACE) {
        if (G.rng() < 0.3) G.rings.push({ x: d.x, y: SURFACE + 2, r: 3, alpha: 0.45 });
        d.y = -12; d.x = G.rng() * (W + 60);
      }
    }
  } else if (G.rainDrops.length) G.rainDrops.length = 0;
}

function updateSkyLife(dt) {
  const drift = G.weather === 'wind' ? 34 : 0;
  for (const c of G.clouds) {
    c.x += (c.speed + drift) * dt;
    if (c.x > W + 190) { c.x = -190; c.y = rand(G.rng, 36, 150); }
  }
  if (G.dayT < 0.8 && G.rng() < dt * 0.05 && G.birds.length < 4) {
    G.birds.push({ x: -30, y: rand(G.rng, 60, 170), speed: rand(G.rng, 55, 90), phase: G.rng() * 6.28 });
    if (G.rng() < 0.5) sfx.bird();
  }
  G.birds = G.birds.filter(b => (b.x += b.speed * dt) < W + 40);
}

function updateFx(dt) {
  for (const p of G.particles) {
    p.age += dt;
    p.vy += (p.grav ?? 620) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.bubble && p.y < SURFACE + 6) p.age = p.life;
  }
  G.particles = G.particles.filter(p => p.age < p.life);
  for (const r of G.rings) { r.r += dt * 46; r.alpha -= dt * 0.75; }
  G.rings = G.rings.filter(r => r.alpha > 0.02);
}

// ---------- render ----------
function render() {
  ctx.save();
  if (G.shake > 0.1) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  drawSky(ctx, G);
  drawWater(ctx, G);
  drawDockAndFisher(ctx, G);
  ctx.restore();
  drawHud(ctx, G);
  if (G.mode === 'title') drawTitle(ctx, G);
  else if (G.mode === 'summary') drawSummary(ctx, G);
  else if (G.paused) drawPause(ctx, G);
  void phaseName;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shot && !G.paused) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
