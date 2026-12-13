// The twelve species of the lake. Each has a silhouette kind, a pattern,
// a preferred depth band (0 surface .. 1 lake bed), spot affinities,
// time-of-day affinity, rarity, fight strength and market value.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', kind: 'small', pattern: 'plain',
    body: '#c9d6dd', belly: '#f2f6f4', fin: '#9fb4bd', accent: '#7d97a3',
    len: 46, kg: [0.04, 0.18], valuePerKg: 90, rarity: 0, strength: 0.35,
    depth: [0.02, 0.3], spots: [3, 3, 1], times: { Dawn: 2, Morning: 3, Midday: 3, Afternoon: 3, Dusk: 2, Night: 1 },
    blurb: 'A bright little schooling fish.' },
  { id: 'perch', name: 'River Perch', kind: 'perch', pattern: 'stripes',
    body: '#7fae4c', belly: '#e9e4b8', fin: '#e07b39', accent: '#3f6128',
    len: 84, kg: [0.2, 1.1], valuePerKg: 70, rarity: 0, strength: 0.55,
    depth: [0.1, 0.45], spots: [3, 2, 1], times: { Dawn: 3, Morning: 3, Midday: 2, Afternoon: 3, Dusk: 3, Night: 0.5 },
    blurb: 'Striped, spiky and always hungry.' },
  { id: 'sunfish', name: 'Pumpkin Sunfish', kind: 'round', pattern: 'dots',
    body: '#e8913a', belly: '#ffd98a', fin: '#b85c2a', accent: '#7a3c1e',
    len: 72, kg: [0.15, 0.7], valuePerKg: 85, rarity: 0, strength: 0.5,
    depth: [0.05, 0.35], spots: [2, 4, 0.5], times: { Dawn: 2, Morning: 3, Midday: 4, Afternoon: 3, Dusk: 2, Night: 0.3 },
    blurb: 'A round copper coin of a fish.' },
  { id: 'trout', name: 'Rainbow Trout', kind: 'trout', pattern: 'speckle',
    body: '#8fb8a8', belly: '#f4ead2', fin: '#6d9684', accent: '#e06a8a',
    len: 110, kg: [0.4, 2.2], valuePerKg: 110, rarity: 1, strength: 0.85,
    depth: [0.15, 0.55], spots: [2, 1, 2], times: { Dawn: 4, Morning: 3, Midday: 1.5, Afternoon: 2, Dusk: 4, Night: 0.5 },
    blurb: 'Leaps like a thrown ribbon.' },
  { id: 'bass', name: 'Largemouth Bass', kind: 'bass', pattern: 'stripe-side',
    body: '#5d8a4a', belly: '#e6e8c8', fin: '#44663a', accent: '#2f4a28',
    len: 124, kg: [0.6, 3.4], valuePerKg: 95, rarity: 1, strength: 1.0,
    depth: [0.2, 0.6], spots: [2, 4, 1], times: { Dawn: 3, Morning: 2, Midday: 2, Afternoon: 3, Dusk: 4, Night: 1 },
    blurb: 'Ambush hunter of the lily pads.' },
  { id: 'pike', name: 'Northern Pike', kind: 'pike', pattern: 'spots-light',
    body: '#6d8f57', belly: '#e8e6c4', fin: '#546f42', accent: '#dfe8b0',
    len: 150, kg: [0.9, 5.5], valuePerKg: 105, rarity: 1, strength: 1.15,
    depth: [0.25, 0.65], spots: [3, 2, 1.5], times: { Dawn: 3, Morning: 2, Midday: 1.5, Afternoon: 2, Dusk: 3, Night: 0.8 },
    blurb: 'A long jaw full of needles.' },
  { id: 'catfish', name: 'Whisker Catfish', kind: 'catfish', pattern: 'plain',
    body: '#5a6274', belly: '#cfd2d8', fin: '#454c5c', accent: '#2e3442',
    len: 140, kg: [1.0, 6.5], valuePerKg: 80, rarity: 1, strength: 1.25,
    depth: [0.55, 1.0], spots: [1, 1, 4], times: { Dawn: 1.5, Morning: 1, Midday: 0.8, Afternoon: 1.5, Dusk: 3, Night: 5 },
    blurb: 'Tastes the dark with its whiskers.' },
  { id: 'eel', name: 'Moon Eel', kind: 'eel', pattern: 'plain',
    body: '#4a5d6b', belly: '#b9c8c4', fin: '#384a56', accent: '#22303a',
    len: 150, kg: [0.5, 2.6], valuePerKg: 150, rarity: 2, strength: 1.1,
    depth: [0.6, 1.0], spots: [1, 0.5, 3], times: { Dawn: 0.5, Morning: 0.3, Midday: 0.2, Afternoon: 0.5, Dusk: 2, Night: 5 },
    blurb: 'A ribbon that only swims by night.' },
  { id: 'koi', name: 'Painted Koi', kind: 'koi', pattern: 'patches',
    body: '#f4efe2', belly: '#ffffff', fin: '#e8ddc8', accent: '#d94f30',
    len: 118, kg: [0.8, 4.2], valuePerKg: 190, rarity: 2, strength: 0.95,
    depth: [0.1, 0.5], spots: [1, 3, 0.5], times: { Dawn: 3, Morning: 3, Midday: 2, Afternoon: 3, Dusk: 3, Night: 1 },
    blurb: 'Someone’s escaped garden jewel.' },
  { id: 'sturgeon', name: 'Old Sturgeon', kind: 'sturgeon', pattern: 'scutes',
    body: '#7b7f72', belly: '#d8d8c8', fin: '#5f6358', accent: '#45483f',
    len: 178, kg: [3.0, 14.0], valuePerKg: 130, rarity: 2, strength: 1.7,
    depth: [0.65, 1.0], spots: [0.3, 0.3, 4], times: { Dawn: 2, Morning: 1, Midday: 1, Afternoon: 1.5, Dusk: 2.5, Night: 3 },
    blurb: 'Older than the dock, and stronger.' },
  { id: 'ghost', name: 'Ghost Carp', kind: 'carp', pattern: 'scales',
    body: '#b9c4c9', belly: '#eef2f0', fin: '#93a5ad', accent: '#6e838e',
    len: 138, kg: [1.2, 5.0], valuePerKg: 240, rarity: 3, strength: 1.35,
    depth: [0.35, 0.8], spots: [0.5, 1, 2.5], times: { Dawn: 2, Morning: 0.5, Midday: 0.3, Afternoon: 0.8, Dusk: 3, Night: 4 },
    blurb: 'Pale as fog. Barely a rumour.' },
  { id: 'aurum', name: 'Aurum, the Gilded', kind: 'koi', pattern: 'gold',
    body: '#f2b63c', belly: '#ffe9a8', fin: '#e08a1e', accent: '#fff3c4',
    len: 168, kg: [2.0, 7.5], valuePerKg: 420, rarity: 4, strength: 1.9,
    depth: [0.2, 0.7], spots: [0.6, 0.8, 1.2], times: { Dawn: 3, Morning: 0.6, Midday: 0.4, Afternoon: 0.8, Dusk: 4, Night: 1.5 },
    blurb: 'The legendary golden fish of the ledger.' },
];
export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#cfd8dc', '#8fd18a', '#6db7e8', '#c792ea', '#ffc93c'];
export function speciesById(id) { return SPECIES.find(s => s.id === id) || SPECIES[0]; }

// Weight the catch table for a spot / depth / time / bait quality.
// Returns a species picked with the supplied rng.
export function rollSpecies(rng, spotIdx, depth01, phase, baitTier) {
  let total = 0;
  const weights = SPECIES.map(sp => {
    let w = sp.spots[spotIdx] || 0;
    const [d0, d1] = sp.depth;
    const mid = (d0 + d1) / 2, half = Math.max(0.12, (d1 - d0) / 2);
    const depthFit = Math.max(0.04, 1 - Math.abs(depth01 - mid) / (half * 1.9));
    w *= depthFit;
    w *= (sp.times[phase] ?? 1);
    // Better bait lifts rare fish; plain worms mostly tempt the commons.
    w *= Math.pow(1 + baitTier * 0.55, sp.rarity);
    if (sp.rarity >= 3 && baitTier < 1) w *= 0.25;
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}
export function rollWeight(rng, sp) {
  const t = Math.pow(rng(), 1.6); // most fish modest, a few whoppers
  return sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t;
}
