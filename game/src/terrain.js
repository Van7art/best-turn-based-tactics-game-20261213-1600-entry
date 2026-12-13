// Terrain types and the three campaign maps (12 x 9 grids).
// Legend: . plain   s sand   f forest   h high ground   r reef   w water   b bridge

export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  '.': { key: '.', name: 'Shoal grass', cost: 1, cover: 0,  defBonus: 0, passable: true,
         desc: 'Open ground. No bonuses.' },
  's': { key: 's', name: 'Sand', cost: 1, cover: 0, defBonus: 0, passable: true,
         desc: 'Soft sand. No bonuses.' },
  'f': { key: 'f', name: 'Palm forest', cost: 2, cover: 20, defBonus: 1, passable: true,
         desc: 'Costs 2 to enter. +20% dodge, +1 defence.' },
  'h': { key: 'h', name: 'High ground', cost: 2, cover: 0, defBonus: 1, passable: true, high: true,
         desc: 'Costs 2 to enter. +1 defence; ranged units gain +1 range and +2 damage.' },
  'r': { key: 'r', name: 'Reef', cost: 2, cover: 10, defBonus: 2, passable: true,
         desc: 'Costs 2 to enter. +10% dodge, +2 defence. Coral cuts both ways.' },
  'w': { key: 'w', name: 'Deep water', cost: Infinity, cover: 0, defBonus: 0, passable: false,
         desc: 'Impassable — except Wave Mages, Gull Scouts and Eel Hexers may wade (cost 2).' },
  'b': { key: 'b', name: 'Bridge', cost: 1, cover: 0, defBonus: 0, passable: true,
         desc: 'A plank bridge over the channel.' },
};

export function parseMap(rows) {
  return rows.map((row) => row.split(''));
}

export function terrainAt(grid, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[grid[y][x]] || TERRAIN['.'];
}

export function moveCost(grid, x, y, unitClass) {
  const t = terrainAt(grid, x, y);
  if (!t) return Infinity;
  if (t.key === 'w') return unitClass && unitClass.wades ? 2 : Infinity;
  return t.cost;
}

export const MISSIONS = [
  {
    name: 'Mission 1 — Dawn Shoals',
    objective: 'Defeat every reef raider holding the bridge.',
    intro: 'Raiders seized the Dawn Shoals bridge at first light. Retake the crossing, banner-bearer — the archipelago is watching.',
    map: [
      '.....w......',
      '..ff.w..rr..',
      '.f...w.r....',
      '...h.w...f..',
      '..s..b..ss..',
      '....rw..f...',
      '.ff..w..h...',
      '.....w...rr.',
      '............',
    ],
    players: [
      ['knight', 1, 4], ['archer', 1, 2], ['mage', 2, 6],
      ['lancer', 1, 6], ['cleric', 0, 4], ['scout', 2, 1],
    ],
    enemies: [
      ['raider', 8, 4], ['raider', 9, 6], ['harpooner', 10, 2],
      ['raider', 10, 5], ['hexer', 9, 1], ['brute', 11, 4],
    ],
  },
  {
    name: 'Mission 2 — Reef Ambush',
    objective: 'Survive the ambush: defeat all raiders among the reefs.',
    intro: 'The tide drops and the reef itself seems to move — Captain Vex left a welcoming party hidden in the coral.',
    map: [
      'w...rr...w..',
      '..ff....ff..',
      '.r..hh..r...',
      '...w....w...',
      '..ss.bb.ss..',
      '...w....w...',
      '.f..rr..f...',
      '..h......h..',
      '...rr..rr...',
    ],
    players: [
      ['knight', 1, 4], ['archer', 1, 1], ['mage', 2, 7],
      ['lancer', 1, 7], ['cleric', 0, 4], ['scout', 2, 2],
    ],
    enemies: [
      ['raider', 6, 4], ['raider', 9, 1], ['harpooner', 10, 7],
      ['hexer', 8, 2], ['brute', 9, 4], ['raider', 10, 4], ['harpooner', 7, 7],
    ],
  },
  {
    name: 'Mission 3 — Bannerfall Atoll',
    objective: 'Defeat Captain Vex and reclaim the Tidebound Banner.',
    intro: 'Vex planted your stolen banner on Bannerfall Atoll and dares you to take it back. End this.',
    map: [
      '.....ww.....',
      '..ff.ww.ff..',
      '.r...bb...r.',
      '...h....h...',
      '..f..hh..f..',
      '...r....r...',
      '.ff..ww..ff.',
      '..s..ww..s..',
      '.....ww.....',
    ],
    players: [
      ['knight', 1, 4], ['archer', 1, 1], ['mage', 2, 7],
      ['lancer', 1, 6], ['cleric', 0, 4], ['scout', 2, 2],
    ],
    enemies: [
      ['captain', 9, 4], ['brute', 8, 3], ['hexer', 10, 1],
      ['harpooner', 10, 7], ['raider', 8, 6], ['raider', 10, 4], ['hexer', 9, 7],
    ],
  },
];
