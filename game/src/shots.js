// Deterministic staged scenes for screenshots: ?shot=cover|bite|catch|shop
// (&seed=N). Built purely by setting real game state, so every pixel comes
// from the game's own renderers. Normal play never touches this.
import { SURFACE, makeRng } from './config.js';
import { speciesById } from './species.js';
import { splash, bubbles } from './state.js';
import { seedAmbient } from './fish-ai.js';
import { rollQuests } from './economy.js';

export function applyShot(G, name, seed) {
  G.shot = name;
  G.rng = makeRng(seed || 20261213);
  G.time = 14.35;
  G.message = '';
  G.panel = null;
  if (name === 'cover') stageCover(G);
  else if (name === 'bite') stageBite(G);
  else if (name === 'catch') stageCatch(G);
  else if (name === 'shop') stageShop(G);
  else G.shot = null;
}

function baseLedger(G) {
  G.day = 3;
  G.coins = 342;
  G.catchesToday = 7;
  G.valueToday = 486;
  G.totalCatches = 23;
  G.rodIdx = 1;
  G.baitIdx = 2;
  G.baitCounts = [999, 6, 5, 0];
  G.dex = { perch: 0.82, bass: 2.1, trout: 1.4, sunfish: 0.5, pike: 3.2, koi: 2.6 };
  G.log = [
    { speciesId: 'perch', name: 'River Perch', kg: 0.64, value: 45, rarity: 0, day: 3, phase: 'Dawn', isNew: false, isRecord: false },
    { speciesId: 'trout', name: 'Rainbow Trout', kg: 1.4, value: 168, rarity: 1, day: 3, phase: 'Morning', isNew: false, isRecord: true },
    { speciesId: 'sunfish', name: 'Pumpkin Sunfish', kg: 0.5, value: 43, rarity: 0, day: 3, phase: 'Midday', isNew: true, isRecord: false },
    { speciesId: 'bass', name: 'Largemouth Bass', kg: 2.1, value: 232, rarity: 1, day: 3, phase: 'Afternoon', isNew: false, isRecord: true },
    { speciesId: 'koi', name: 'Painted Koi', kg: 2.6, value: 756, rarity: 2, day: 3, phase: 'Dusk', isNew: true, isRecord: false },
  ];
  rollQuests(G);
  G.quests[0].progress = Math.min(2, G.quests[0].goal);
  if (G.quests[1]) G.quests[1].progress = Math.min(4, G.quests[1].goal);
}

function stageCover(G) {
  baseLedger(G);
  G.spotIdx = 1;                 // Lily Pads at golden hour
  G.dayT = 0.845;                // dusk gold
  G.weather = 'clear';
  seedAmbient(G);
  G.mode = 'fighting';
  G.rodBend = 0.58;
  G.fisherLean = 0.55;
  const aurum = speciesById('aurum');
  G.fight = {
    species: aurum, kg: 5.8, len: 252,
    distance: 44, tension: 57, strain: 0, slack: 0,
    surgeState: 'calm', surgeTimer: 3, jumpT: 0.44, jumpTimer: 4,
    x: 848, y: SURFACE - 122, dir: -1, reelClick: 0, phase: 1.2,
  };
  G.bobber = null;
  // Frozen splash crown where the legend broke the surface.
  splash(G, 848, SURFACE, 46, 1.5);
  splash(G, 790, SURFACE, 20, 1.0);
  for (const p of G.particles) { p.age = p.life * (0.25 + G.rng() * 0.4); p.x += p.vx * 0.22; p.y += p.vy * 0.22 + 30; }
  G.rings.push({ x: 848, y: SURFACE + 3, r: 44, alpha: 0.85 });
  G.rings.push({ x: 848, y: SURFACE + 3, r: 78, alpha: 0.5 });
  G.rings.push({ x: 848, y: SURFACE + 3, r: 118, alpha: 0.3 });
}

function stageBite(G) {
  baseLedger(G);
  G.spotIdx = 1;
  G.dayT = 0.3;                  // bright morning, clear underwater read
  G.weather = 'clear';
  G.mode = 'waiting';
  G.rodBend = 0.12;
  G.bobber = { x: 872, y: SURFACE, vx: 0, vy: 0, landed: true, depth01: 0.42, targetDepth01: 0.42, dip: 7 };
  G.castX = 872;
  G.bitePhase = 'nibble-wait';
  const bass = speciesById('bass');
  G.visitor = { species: bass, kg: 2.4, x: 772, y: 472, dir: 1, len: 158, phase: 0.7, speed: 70, nibblesLeft: 2 };
  // A readable crowd around the hook.
  const crowd = [
    ['perch', 1010, 420, -1, 104], ['sunfish', 700, 392, 1, 92],
    ['trout', 1085, 540, -1, 128], ['minnow', 960, 380, -1, 58],
    ['koi', 640, 560, 1, 132], ['pike', 1120, 640, -1, 150],
  ];
  G.ambient = crowd.map(([id, x, y, dir, len], i) => ({
    species: speciesById(id), x, y, dir, len, speed: 20, phase: i * 1.3, depth01: 0.5,
  }));
  G.rings.push({ x: 872, y: SURFACE + 2, r: 16, alpha: 0.9 });
  G.rings.push({ x: 872, y: SURFACE + 2, r: 34, alpha: 0.6 });
  G.rings.push({ x: 872, y: SURFACE + 2, r: 56, alpha: 0.35 });
  bubbles(G, 872, 470, 10);
  G.shotPrompt = 'WAIT FOR THE TAKE…';
}

function stageCatch(G) {
  baseLedger(G);
  G.spotIdx = 0;
  G.dayT = 0.68;                 // warm afternoon
  G.weather = 'clear';
  seedAmbient(G);
  G.mode = 'card';
  G.panel = 'log';
  G.cardOffsetX = -196;
  const koi = speciesById('koi');
  G.card = { species: koi, speciesId: 'koi', name: koi.name, kg: 2.6, value: 756, rarity: 2, isNew: true, isRecord: false };
  G.catchesToday = 6;
  G.valueToday = 612;
  G.coins = 428;
  G.rodBend = 0.1;
}

function stageShop(G) {
  baseLedger(G);
  G.spotIdx = 2;                 // Deep Drop behind the shop
  G.dayT = 0.87;                 // dusk
  G.weather = 'clear';
  seedAmbient(G);
  G.mode = 'idle';
  G.panel = 'shop';
  G.coins = 386;
  G.rodIdx = 1;
  G.baitCounts = [999, 6, 5, 0];
  G.rodBend = 0.08;
}
