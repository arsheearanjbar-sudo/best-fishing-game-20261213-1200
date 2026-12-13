// Ambient lake life + the interested visitor that inspects your bait.
import { W, SURFACE, clamp, rand } from './config.js';
import { SPECIES, rollSpecies, rollWeight } from './species.js';
import { SPOTS } from './spots.js';
import { phaseName } from './config.js';
import { BAITS } from './state.js';

export function seedAmbient(G) {
  G.ambient = [];
  const spot = SPOTS[G.spotIdx];
  for (let i = 0; i < 11; i++) {
    const sp = SPECIES[Math.floor(G.rng() * 8)]; // mostly commons drifting by
    G.ambient.push({
      species: sp,
      x: rand(G.rng, 330, W - 60),
      y: rand(G.rng, SURFACE + 46, spot.bedY - 40),
      dir: G.rng() < 0.5 ? -1 : 1,
      speed: rand(G.rng, 14, 42),
      len: sp.len * rand(G.rng, 0.55, 0.95),
      phase: G.rng() * 6.28,
      depth01: 0.5,
    });
  }
  for (const f of G.ambient) f.depth01 = (f.y - SURFACE) / (spot.bedY - SURFACE);
}

export function updateAmbient(G, dt) {
  const spot = SPOTS[G.spotIdx];
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(G.time * 0.9 + f.phase) * 7 * dt;
    // Keep each fish near its home depth band.
    const homeY = SURFACE + 30 + f.species.depth[0] * (spot.bedY - SURFACE - 60)
      + (f.species.depth[1] - f.species.depth[0]) * (spot.bedY - SURFACE) * 0.4;
    f.y += (homeY - f.y) * 0.12 * dt;
    f.y = clamp(f.y, SURFACE + 30, spot.bedY - 24);
    if (f.x < 330) { f.dir = 1; }
    if (f.x > W - 50) { f.dir = -1; }
    if (G.rng() < dt * 0.02) f.dir *= -1;
  }
}

// Roll who comes to inspect the bait, based on spot/depth/time/bait.
export function spawnVisitor(G, hookX, hookY, depth01) {
  const baitTier = BAITS[G.baitIdx].tier;
  const sp = rollSpecies(G.rng, G.spotIdx, depth01, phaseName(G.dayT), baitTier);
  const fromLeft = G.rng() < 0.5;
  const startX = clamp(hookX + (fromLeft ? -340 : 340), 350, W - 60);
  G.visitor = {
    species: sp,
    kg: rollWeight(G.rng, sp),
    x: startX,
    y: clamp(hookY + rand(G.rng, -30, 40), SURFACE + 36, SPOTS[G.spotIdx].bedY - 26),
    dir: fromLeft ? 1 : -1,
    len: sp.len * (0.8 + Math.min(0.7, rollWeight(G.rng, sp) / sp.kg[1])),
    phase: G.rng() * 6.28,
    speed: rand(G.rng, 55, 85),
  };
  G.bitePhase = 'approach';
  G.biteTimer = 0;
  return G.visitor;
}
