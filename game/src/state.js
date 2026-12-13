// Central game state + save/load. One plain object threaded through
// every module; mode is the top-level state machine.
import { SAVE_KEY, makeRng } from './config.js';

export const BAITS = [
  { id: 'worm', name: 'Garden Worms', tier: 0, price: 0, pack: 999, note: 'Free forever. Commons love them.' },
  { id: 'corn', name: 'Sweet Corn', tier: 1, price: 25, pack: 10, note: 'Tempts uncommon fish.' },
  { id: 'shrimp', name: 'River Shrimp', tier: 2, price: 70, pack: 8, note: 'Rare fish take notice.' },
  { id: 'glow', name: 'Glow Lure', tier: 3, price: 160, pack: 5, note: 'For epics and legends.' },
];
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, castBonus: 0, tensionEase: 1.0, color: '#b98d4f', note: 'Grandfather’s old rod.' },
  { id: 'fiber', name: 'Fiberglass Rod', price: 180, castBonus: 90, tensionEase: 0.85, color: '#4a7fa5', note: 'Longer casts, softer fights.' },
  { id: 'carbon', name: 'Carbon Rod', price: 450, castBonus: 180, tensionEase: 0.7, color: '#3c4048', note: 'Feather light, iron strong.' },
  { id: 'moonlit', name: 'Moonlit Rod', price: 1100, castBonus: 280, tensionEase: 0.55, color: '#8e6fc8', note: 'It hums near big fish.' },
];

export function createState(seed = 1234567) {
  return {
    rng: makeRng(seed),
    seed,
    mode: 'title',           // title | idle | charging | flying | waiting | fighting | card | summary
    paused: false,
    muted: false,
    shot: null,              // screenshot staging mode name, if any
    time: 0,                 // global animation clock (s)
    day: 1,
    dayT: 0.04,              // 0 dawn .. 1 night
    weather: 'clear',        // clear | rain | wind
    weatherTimer: 40,
    spotIdx: 0,
    coins: 60,
    catchesToday: 0,
    valueToday: 0,
    bestToday: null,
    totalCatches: 0,
    log: [],                 // {speciesId, name, kg, value, day, phase, isRecord, isNew}
    dex: {},                 // speciesId -> best kg
    baitIdx: 0,
    baitCounts: [999, 0, 0, 0],
    rodIdx: 0,
    quests: [],
    message: '', messageUntil: 0,
    // casting / bobber
    aimAngle: -0.72,         // radians from horizontal
    power: 0, powerDir: 1,
    bobber: null,            // {x,y,vx,vy,landed,depth01,targetDepth01}
    castX: 0,
    // bite sequence
    visitor: null,           // {species, kg, x,y,dir, phase, timer, nibblesLeft}
    bitePhase: 'none',       // none | approach | nibble-wait | nibble | take | scared | missed
    biteTimer: 0,
    hookFlash: 0,
    // fight
    fight: null,             // {species, kg, distance, tension, strain, slack, surgeState, surgeTimer, x, y, jumpT}
    reeling: false,
    // fx
    particles: [],
    rings: [],               // surface ripple rings {x,y,r,alpha}
    ambient: [],             // background fish
    clouds: [],
    rainDrops: [],
    birds: [],
    panel: null,             // null | 'log' | 'shop'
    card: null,              // last catch card data
    cardTimer: 0,
    summary: null,
    questToast: '', questToastUntil: 0,
    rodBend: 0,
    fisherLean: 0,
    shake: 0,
  };
}

export function saveGame(G) {
  try {
    const data = {
      coins: G.coins, day: G.day, dex: G.dex, log: G.log.slice(-80),
      baitCounts: G.baitCounts, baitIdx: G.baitIdx, rodIdx: G.rodIdx,
      totalCatches: G.totalCatches, muted: G.muted,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) { /* storage unavailable: play on without saving */ }
}
export function loadGame(G) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    G.coins = d.coins ?? G.coins;
    G.day = d.day ?? G.day;
    G.dex = d.dex || {};
    G.log = Array.isArray(d.log) ? d.log : [];
    G.baitCounts = d.baitCounts || G.baitCounts;
    G.baitIdx = d.baitIdx ?? 0;
    G.rodIdx = d.rodIdx ?? 0;
    G.totalCatches = d.totalCatches ?? 0;
    G.muted = !!d.muted;
    return true;
  } catch (e) { return false; }
}
export function say(G, msg, seconds = 2.6) {
  G.message = msg;
  G.messageUntil = G.time + seconds;
}
export function rodTip(G) {
  // Rod butt in the fisher's hands; tip bends with tension / cast charge.
  const bend = G.rodBend;
  const baseX = 248, baseY = 226;
  const len = 168;
  const ang = -0.98 + bend * 0.55;
  return {
    buttX: baseX, buttY: baseY,
    x: baseX + Math.cos(ang) * len,
    y: baseY + Math.sin(ang) * len,
    midX: baseX + Math.cos(ang + bend * 0.18) * len * 0.55,
    midY: baseY + Math.sin(ang + bend * 0.18) * len * 0.55,
  };
}
export function splash(G, x, y, n = 18, power = 1, color = 'rgba(220,245,255,0.9)') {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (G.rng() - 0.5) * 1.5;
    const sp = (60 + G.rng() * 190) * power;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + G.rng() * 0.6, age: 0, r: 1.6 + G.rng() * 3.2, color, grav: 620,
    });
  }
  G.rings.push({ x, y: y + 2, r: 6, alpha: 0.8 });
  G.rings.push({ x, y: y + 2, r: 2, alpha: 0.6 });
}
export function bubbles(G, x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + (G.rng() - 0.5) * 26, y: y + (G.rng() - 0.5) * 14,
      vx: (G.rng() - 0.5) * 14, vy: -26 - G.rng() * 40,
      life: 0.8 + G.rng() * 0.9, age: 0, r: 1.4 + G.rng() * 2.6,
      color: 'rgba(210,240,255,0.75)', grav: -30, bubble: true,
    });
  }
}
