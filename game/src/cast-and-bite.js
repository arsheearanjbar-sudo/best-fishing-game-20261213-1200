// Casting (aim + charged power arc), bobber flight, depth control and
// the bite-reading sequence: approach -> nibbles (fake) -> the take.
import { W, SURFACE, clamp, rand, phaseName } from './config.js';
import { RODS, BAITS, rodTip, splash, bubbles, say, saveGame } from './state.js';
import { SPOTS } from './spots.js';
import { spawnVisitor } from './fish-ai.js';
import { startFight } from './fight.js';
import { sfx } from './audio.js';

export function beginCharge(G) {
  if (G.mode !== 'idle') return;
  G.mode = 'charging';
  G.power = 0;
  G.powerDir = 1;
}
export function updateCharge(G, dt) {
  G.power += G.powerDir * dt * 85;
  if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
  if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  G.rodBend += (0.25 + G.power / 220 - G.rodBend) * Math.min(1, dt * 8);
}
// Predicted landing point for the arc preview.
export function castPreview(G) {
  const tip = rodTip(G);
  const speed = 330 + (G.power / 100) * (560 + RODS[G.rodIdx].castBonus);
  let x = tip.x, y = tip.y;
  let vx = Math.cos(G.aimAngle) * speed;
  let vy = Math.sin(G.aimAngle) * speed;
  const pts = [];
  for (let i = 0; i < 90; i++) {
    const dt = 0.045;
    vy += 780 * dt;
    x += vx * dt; y += vy * dt;
    if (i % 3 === 0) pts.push({ x, y });
    if (y >= SURFACE && vy > 0) break;
  }
  return { pts, landX: clamp(x, 350, W - 40) };
}
export function releaseCast(G) {
  if (G.mode !== 'charging') return;
  const tip = rodTip(G);
  const speed = 330 + (G.power / 100) * (560 + RODS[G.rodIdx].castBonus);
  G.bobber = {
    x: tip.x, y: tip.y,
    vx: Math.cos(G.aimAngle) * speed,
    vy: Math.sin(G.aimAngle) * speed,
    landed: false, depth01: 0.35, targetDepth01: 0.35, dip: 0,
  };
  G.mode = 'flying';
  G.rodBend = 0.05;
  sfx.cast();
  // Bait is spent per cast (worms are endless).
  if (G.baitIdx > 0) {
    if (G.baitCounts[G.baitIdx] > 0) G.baitCounts[G.baitIdx] -= 1;
    if (G.baitCounts[G.baitIdx] <= 0) {
      say(G, `Out of ${BAITS[G.baitIdx].name} — back to Garden Worms.`, 3);
      G.baitIdx = 0;
    }
    saveGame(G);
  }
}
export function updateBobberFlight(G, dt) {
  const b = G.bobber;
  if (!b || b.landed) return;
  b.vy += 780 * dt;
  if (G.weather === 'wind') b.vx += 26 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y >= SURFACE && b.vy > 0) {
    b.y = SURFACE;
    b.landed = true;
    b.x = clamp(b.x, 352, W - 42);
    G.castX = b.x;
    G.mode = 'waiting';
    splash(G, b.x, SURFACE, 14, 0.75);
    sfx.plop();
    G.bitePhase = 'none';
    G.biteTimer = rand(G.rng, 1.6, 3.4); // pause before a visitor rolls in
    say(G, 'Bobber down. W/S or wheel sets hook depth. Watch the fish…', 2.8);
  }
  if (b.x > W - 30) { b.x = W - 30; b.vx = 0; }
}
export function hookPos(G) {
  const b = G.bobber;
  const spot = SPOTS[G.spotIdx];
  const depthY = SURFACE + 34 + b.depth01 * (spot.bedY - SURFACE - 70);
  return { x: b.x + Math.sin(G.time * 0.8) * 4, y: depthY };
}
export function adjustDepth(G, delta) {
  if (!G.bobber || !G.bobber.landed) return;
  G.bobber.targetDepth01 = clamp(G.bobber.targetDepth01 + delta, 0.03, 1);
}

// The bite state machine. Reading matters: nibbles are lies, the take
// (big dip + splash + "!") is the moment to strike.
export function updateBite(G, dt) {
  const b = G.bobber;
  if (!b || !b.landed) return;
  b.depth01 += (b.targetDepth01 - b.depth01) * Math.min(1, dt * 2.2);
  b.dip = Math.max(0, b.dip - dt * 46);
  const hook = hookPos(G);
  G.biteTimer -= dt;

  if (G.bitePhase === 'none') {
    if (G.biteTimer <= 0) spawnVisitor(G, hook.x, hook.y, b.depth01);
    return;
  }
  const v = G.visitor;
  if (!v) { G.bitePhase = 'none'; G.biteTimer = rand(G.rng, 1.5, 3); return; }

  if (G.bitePhase === 'approach') {
    const tx = hook.x - v.dir * (v.len * 0.62);
    const ty = hook.y + Math.sin(G.time * 2.4 + v.phase) * 6;
    const dx = tx - v.x, dy = ty - v.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      v.x += (dx / d) * Math.min(d, v.speed * dt);
      v.y += (dy / d) * Math.min(d, v.speed * dt);
    } else {
      G.bitePhase = 'nibble-wait';
      G.biteTimer = rand(G.rng, 0.7, 1.8);
      v.nibblesLeft = 1 + Math.floor(G.rng() * 3);
    }
  } else if (G.bitePhase === 'nibble-wait') {
    v.x += Math.sin(G.time * 3 + v.phase) * 9 * dt;
    v.y += Math.cos(G.time * 2.2 + v.phase) * 7 * dt;
    if (G.biteTimer <= 0) {
      if (v.nibblesLeft > 0) {
        v.nibblesLeft -= 1;
        G.bitePhase = 'nibble';
        G.biteTimer = 0.42;
        b.dip = 7;
        G.rings.push({ x: b.x, y: SURFACE + 2, r: 4, alpha: 0.75 });
        bubbles(G, hook.x, hook.y, 3);
        sfx.nibble();
      } else {
        G.bitePhase = 'take';
        G.biteTimer = 0.95; // the strike window
        b.dip = 20;
        splash(G, b.x, SURFACE, 12, 0.8);
        G.rings.push({ x: b.x, y: SURFACE + 2, r: 8, alpha: 0.95 });
        sfx.take();
      }
    }
  } else if (G.bitePhase === 'nibble') {
    v.x += v.dir * 26 * dt; // a quick peck at the bait
    if (G.biteTimer <= 0) {
      G.bitePhase = 'nibble-wait';
      G.biteTimer = rand(G.rng, 0.55, 1.5);
    }
  } else if (G.bitePhase === 'take') {
    v.x += v.dir * 14 * dt;
    b.dip = 20 + Math.sin(G.time * 26) * 4;
    if (G.biteTimer <= 0) {
      G.bitePhase = 'missed';
      G.biteTimer = 1.1;
      say(G, 'Too slow — it spat the hook and drifted off.', 2.6);
      sfx.escape();
    }
  } else if (G.bitePhase === 'scared' || G.bitePhase === 'missed') {
    v.x += -v.dir * 190 * dt;
    v.y += 26 * dt;
    if (G.biteTimer <= 0) {
      G.visitor = null;
      G.bitePhase = 'none';
      G.biteTimer = rand(G.rng, 2.0, 4.2);
    }
  }
}

// Player pressed Space / clicked while waiting.
export function attemptHook(G) {
  if (G.mode !== 'waiting' || !G.bobber) return;
  G.hookFlash = 0.25;
  if (G.bitePhase === 'take') {
    startFight(G);
  } else if (G.visitor && (G.bitePhase === 'approach' || G.bitePhase === 'nibble-wait' || G.bitePhase === 'nibble')) {
    G.bitePhase = 'scared';
    G.biteTimer = 1.0;
    splash(G, G.bobber.x, SURFACE, 8, 0.6);
    say(G, 'Too early! You yanked it away — the fish bolted. Wait for the big dip.', 3);
    sfx.escape();
  } else {
    // No fish near: a harmless twitch, small chance to draw attention.
    G.bobber.dip = 6;
    G.rings.push({ x: G.bobber.x, y: SURFACE + 2, r: 4, alpha: 0.5 });
    sfx.nibble();
  }
}
export function reelIn(G) {
  if (G.mode !== 'waiting') return;
  G.bobber = null;
  G.visitor = null;
  G.bitePhase = 'none';
  G.mode = 'idle';
  say(G, 'Reeled in. Cast again when ready.', 1.8);
}
export { phaseName };
