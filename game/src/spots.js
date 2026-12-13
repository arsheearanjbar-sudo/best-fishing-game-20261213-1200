// The three fishing spots: scenery recipe + character.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    tagline: 'Perch and pike hide in the reeds.',
    bedY: 648,                 // shallower bed
    reedDensity: 26, lilyCount: 3, rockCount: 4, plantCount: 10,
    hillSeed: 11, treeCount: 7,
    waterTint: 'rgba(90,160,120,0.10)',
  },
  {
    id: 'lilies', name: 'Lily Pads', key: '2',
    tagline: 'Bass and koi drift under the pads.',
    bedY: 668,
    reedDensity: 8, lilyCount: 16, rockCount: 3, plantCount: 14,
    hillSeed: 23, treeCount: 9,
    waterTint: 'rgba(60,150,110,0.12)',
  },
  {
    id: 'deep', name: 'Deep Drop', key: '3',
    tagline: 'Catfish, sturgeon and darker things.',
    bedY: 692,
    reedDensity: 3, lilyCount: 0, rockCount: 9, plantCount: 6,
    hillSeed: 37, treeCount: 5,
    waterTint: 'rgba(30,60,110,0.16)',
  },
];
