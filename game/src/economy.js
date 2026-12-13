// Catch recording, the ledger (log + dex), shop purchases and quests.
import { BAITS, RODS, saveGame, say } from './state.js';
import { RARITY_NAMES, speciesById } from './species.js';
import { phaseName } from './config.js';
import { sfx } from './audio.js';

export function catchValue(sp, kg) {
  return Math.max(2, Math.round(kg * sp.valuePerKg * (1 + sp.rarity * 0.35)));
}

export function recordCatch(G, sp, kg) {
  const value = catchValue(sp, kg);
  const isNew = !(sp.id in G.dex);
  const isRecord = !isNew && kg > G.dex[sp.id];
  if (isNew || isRecord) G.dex[sp.id] = kg;
  const entry = {
    speciesId: sp.id, name: sp.name, kg, value, rarity: sp.rarity,
    day: G.day, phase: phaseName(G.dayT), isNew, isRecord,
  };
  G.log.push(entry);
  G.coins += value;
  G.catchesToday += 1;
  G.valueToday += value;
  G.totalCatches += 1;
  if (!G.bestToday || value > G.bestToday.value) G.bestToday = entry;
  G.card = { ...entry, species: sp };
  checkQuests(G, entry);
  saveGame(G);
  return entry;
}

const QUEST_POOL = [
  { id: 'perch3', text: 'Catch 3 River Perch', goal: 3, reward: 60, match: e => e.speciesId === 'perch' },
  { id: 'any5', text: 'Catch 5 fish today', goal: 5, reward: 70, match: () => true },
  { id: 'earn200', text: 'Earn 200 coins from catches', goal: 200, reward: 80, valueQuest: true },
  { id: 'rare1', text: 'Catch a Rare (or better) fish', goal: 1, reward: 120, match: e => e.rarity >= 2 },
  { id: 'bass2', text: 'Catch 2 Largemouth Bass', goal: 2, reward: 80, match: e => e.speciesId === 'bass' },
  { id: 'heavy', text: 'Land a fish over 2 kg', goal: 1, reward: 90, match: e => e.kg >= 2 },
  { id: 'trout2', text: 'Catch 2 Rainbow Trout', goal: 2, reward: 85, match: e => e.speciesId === 'trout' },
  { id: 'species4', text: 'Catch 4 different species', goal: 4, reward: 100, speciesQuest: true },
];
export function rollQuests(G) {
  const pool = [...QUEST_POOL];
  G.quests = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(G.rng() * pool.length);
    const q = pool.splice(idx, 1)[0];
    G.quests.push({ ...q, progress: 0, done: false, seenSpecies: [] });
  }
}
function checkQuests(G, entry) {
  for (const q of G.quests) {
    if (q.done) continue;
    if (q.valueQuest) q.progress = Math.min(q.goal, q.progress + entry.value);
    else if (q.speciesQuest) {
      if (!q.seenSpecies.includes(entry.speciesId)) q.seenSpecies.push(entry.speciesId);
      q.progress = q.seenSpecies.length;
    } else if (q.match && q.match(entry)) q.progress += 1;
    if (q.progress >= q.goal) {
      q.done = true;
      G.coins += q.reward;
      G.questToast = `Quest complete: ${q.text}  +${q.reward} coins`;
      G.questToastUntil = G.time + 4;
      sfx.quest();
    }
  }
}

export function buyBait(G, idx) {
  const bait = BAITS[idx];
  if (idx === 0) { G.baitIdx = 0; say(G, 'Garden Worms equipped — free forever.'); return true; }
  if (G.coins < bait.price) { say(G, `Not enough coins for ${bait.name}.`); return false; }
  G.coins -= bait.price;
  G.baitCounts[idx] += bait.pack;
  G.baitIdx = idx;
  sfx.coin();
  say(G, `Bought ${bait.pack} × ${bait.name}. Equipped.`);
  saveGame(G);
  return true;
}
export function buyRod(G, idx) {
  const rod = RODS[idx];
  if (idx <= G.rodIdx) { say(G, idx === G.rodIdx ? 'That rod is already in your hands.' : 'You own a better rod already.'); return false; }
  if (G.coins < rod.price) { say(G, `Not enough coins for the ${rod.name}.`); return false; }
  G.coins -= rod.price;
  G.rodIdx = idx;
  sfx.coin();
  say(G, `The ${rod.name} is yours. Casts fly farther now.`);
  saveGame(G);
  return true;
}
export function dexProgress(G) {
  return { found: Object.keys(G.dex).length, total: 12 };
}
export function rarityLabel(r) { return RARITY_NAMES[r] || 'Common'; }
export { speciesById };
