// The fight: a tension tug-of-war. Hold to reel (tension climbs, fish
// nears), release to let it run (tension falls). Surges are telegraphed;
// max tension snaps the line, long slack lets the fish shake free.
import { SURFACE, clamp, rand } from './config.js';
import { RODS, splash, bubbles, say, rodTip } from './state.js';
import { recordCatch } from './economy.js';
import { sfx } from './audio.js';

export function startFight(G) {
  const v = G.visitor;
  const castSpan = clamp((G.castX - 360) / 760, 0.15, 1);
  G.fight = {
    species: v.species,
    kg: v.kg,
    len: v.len,
    distance: 34 + castSpan * 62,       // 0 = at the dock, 100 = far water
    tension: 42,
    strain: 0,                           // time spent at max tension
    slack: 0,                            // time spent with a slack line
    surgeState: 'calm',                  // calm | telegraph | surge
    surgeTimer: rand(G.rng, 2.2, 4.2),
    x: v.x, y: v.y,
    dir: -1,
    jumpT: -1,                           // >=0 while airborne
    jumpTimer: rand(G.rng, 2.5, 5),
    reelClick: 0,
    phase: G.rng() * 6.28,
  };
  G.visitor = null;
  G.bitePhase = 'none';
  G.mode = 'fighting';
  G.shake = Math.max(G.shake, 3);
  splash(G, G.fight.x, SURFACE, 22, 1.1);
  bubbles(G, G.fight.x, G.fight.y, 10);
  sfx.hook(); sfx.splash();
  say(G, `Hooked a ${v.species.name}! Hold to reel — ease off on surges!`, 3);
}

export function updateFight(G, dt) {
  const f = G.fight;
  if (!f) return null;
  const rod = RODS[G.rodIdx];
  const strength = f.species.strength * (0.75 + Math.min(0.9, f.kg / Math.max(0.4, f.species.kg[1])));

  // Surge cycle: calm -> telegraph (fish flashes, shakes) -> surge.
  f.surgeTimer -= dt;
  if (f.surgeState === 'calm' && f.surgeTimer <= 0) {
    f.surgeState = 'telegraph'; f.surgeTimer = 0.75; sfx.surge();
  } else if (f.surgeState === 'telegraph' && f.surgeTimer <= 0) {
    f.surgeState = 'surge'; f.surgeTimer = rand(G.rng, 0.9, 1.5);
    splash(G, f.x, SURFACE, 12, 0.8);
  } else if (f.surgeState === 'surge' && f.surgeTimer <= 0) {
    f.surgeState = 'calm'; f.surgeTimer = rand(G.rng, 2.4, 4.6) / strength;
  }
  const surging = f.surgeState === 'surge';

  if (G.reeling) {
    const gain = (surging ? 46 : 24) * strength * rod.tensionEase;
    f.tension += gain * dt;
    const pull = (surging ? 1.5 : 8.5) / (0.7 + strength * 0.45);
    f.distance -= pull * dt;
    f.reelClick -= dt;
    if (f.reelClick <= 0) { sfx.reel(); f.reelClick = 0.09; }
  } else {
    f.tension -= (surging ? 16 : 30) * dt;
    f.distance += (surging ? 9.5 : 2.2) * strength * dt; // the fish runs
  }
  f.tension = clamp(f.tension, 0, 100);
  f.distance = clamp(f.distance, 0, 108);

  // Failure clocks.
  if (f.tension >= 99) f.strain += dt; else f.strain = Math.max(0, f.strain - dt * 2);
  if (f.tension <= 4) f.slack += dt; else f.slack = Math.max(0, f.slack - dt * 2);
  const snapLimit = 0.85 / rod.tensionEase;
  if (f.strain > snapLimit) return endFight(G, 'snapped');
  if (f.slack > 3.0) return endFight(G, 'escaped');
  if (f.distance <= 0.5) return endFight(G, 'caught');

  // Position: distance maps to x; y rides its depth, with jumps.
  const targetX = 372 + (f.distance / 100) * 800;
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  f.dir = G.reeling ? -1 : 1;
  const depthY = SURFACE + 70 + f.species.depth[0] * 300 + Math.sin(G.time * 1.7 + f.phase) * 26;
  f.jumpTimer -= dt;
  if (f.jumpT < 0 && f.jumpTimer <= 0 && f.distance < 78) { f.jumpT = 0; splash(G, f.x, SURFACE, 14, 0.9); sfx.splash(); }
  if (f.jumpT >= 0) {
    f.jumpT += dt / 0.85;
    const arc = Math.sin(Math.min(1, f.jumpT) * Math.PI);
    f.y = SURFACE - 6 - arc * 118;
    if (f.jumpT >= 1) { f.jumpT = -1; f.jumpTimer = rand(G.rng, 3, 6); splash(G, f.x, SURFACE, 18, 1); sfx.splash(); }
  } else {
    f.y += (depthY - f.y) * Math.min(1, dt * 2.4);
  }
  if (G.rng() < dt * 2.2) bubbles(G, f.x, f.y, 2);
  G.rodBend += ((f.tension / 100) * 0.95 - G.rodBend) * Math.min(1, dt * 6);
  return null;
}

function endFight(G, outcome) {
  const f = G.fight;
  G.fight = null;
  G.bobber = null;
  G.reeling = false;
  if (outcome === 'caught') {
    splash(G, 360, SURFACE, 30, 1.3);
    G.shake = Math.max(G.shake, 4);
    recordCatch(G, f.species, f.kg);
    G.mode = 'card';
    G.cardTimer = 0;
    sfx.splash(); sfx.chime(f.species.rarity);
  } else if (outcome === 'snapped') {
    sfx.snap();
    say(G, `The line snapped! The ${f.species.name} is gone. Ease off before the red zone cooks.`, 3.4);
    G.mode = 'idle';
  } else {
    sfx.escape();
    say(G, `Too much slack — the ${f.species.name} shook the hook free.`, 3.2);
    G.mode = 'idle';
  }
  return outcome;
}

export function tensionZone(t) {
  if (t < 18) return 'slack';
  if (t <= 78) return 'green';
  if (t < 92) return 'hot';
  return 'danger';
}
export { rodTip };
