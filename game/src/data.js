// Unit classes, abilities and difficulty tuning for Tidebound Banner.
// Every class has a distinct move / range / ability profile.

export const CLASSES = {
  knight: {
    key: 'knight', name: 'Banner Knight', side: 'player', glyph: '⚑',
    hp: 34, atk: 10, def: 4, move: 4, range: 1, minRange: 1, speed: 6,
    color: '#0e7c86', trim: '#f2c14e', weapon: 'banner',
    desc: 'Armoured standard-bearer. Slow, near-unbreakable, inspires the line.',
    ability: { name: 'Banner Rally', kind: 'self', cooldown: 3, range: 0,
      desc: 'Heal every ally within 2 tiles for 6 HP.' },
  },
  archer: {
    key: 'archer', name: 'Tide Archer', side: 'player', glyph: '➶',
    hp: 22, atk: 9, def: 1, move: 5, range: 3, minRange: 2, speed: 9,
    color: '#1b9aaa', trim: '#ffe8a3', weapon: 'bow',
    desc: 'Longbow of driftwood and sinew. Deadly from high ground, fragile up close.',
    ability: { name: 'Piercing Volley', kind: 'enemy', cooldown: 3, range: 4,
      desc: 'A shot at range 4 that ignores armour (+4 damage).' },
  },
  mage: {
    key: 'mage', name: 'Wave Mage', side: 'player', glyph: '≈',
    hp: 20, atk: 11, def: 1, move: 4, range: 3, minRange: 1, speed: 7,
    color: '#26547c', trim: '#7fe7dc', weapon: 'staff',
    desc: 'Calls the tide itself. Splash damage, and can wade through water.',
    ability: { name: 'Tidal Nova', kind: 'tile', cooldown: 4, range: 3,
      desc: 'Blast a tile and all neighbours for heavy splash damage.' },
    wades: true,
  },
  lancer: {
    key: 'lancer', name: 'Reef Lancer', side: 'player', glyph: '♞',
    hp: 28, atk: 11, def: 2, move: 6, range: 1, minRange: 1, speed: 10,
    color: '#ef476f', trim: '#ffd166', weapon: 'lance',
    desc: 'Charges across the shoals on a coral lance. Fastest striker in the banner.',
    ability: { name: 'Reef Charge', kind: 'enemy', cooldown: 3, range: 3,
      desc: 'Charge an enemy within 3 tiles: +6 damage and knockback.' },
  },
  cleric: {
    key: 'cleric', name: 'Mist Cleric', side: 'player', glyph: '✚',
    hp: 24, atk: 6, def: 2, move: 5, range: 2, minRange: 1, speed: 8,
    color: '#f4f1de', trim: '#0e7c86', weapon: 'censer',
    desc: 'Keeper of the dawn mist. Mends wounds and smites raiders at short range.',
    ability: { name: 'Mending Tide', kind: 'ally', cooldown: 2, range: 3,
      desc: 'Restore 12 HP to an ally within 3 tiles.' },
  },
  scout: {
    key: 'scout', name: 'Gull Scout', side: 'player', glyph: '🕊',
    hp: 21, atk: 8, def: 1, move: 7, range: 2, minRange: 1, speed: 12,
    color: '#ffd166', trim: '#26547c', weapon: 'knives',
    desc: 'Runs the reef-tops like a gull on the wind. First to act, hard to pin down.',
    ability: { name: 'Gull Dash', kind: 'self', cooldown: 3, range: 0,
      desc: 'Immediately move again up to 4 extra tiles.' },
    wades: true,
  },
  // ---- Reef raiders (enemy force) ----
  raider: {
    key: 'raider', name: 'Reef Raider', side: 'enemy', glyph: '⚔',
    hp: 24, atk: 9, def: 2, move: 5, range: 1, minRange: 1, speed: 8,
    color: '#9d0208', trim: '#faa307', weapon: 'cutlass',
    desc: 'Cutlass and spite. The backbone of every raider crew.',
    ability: { name: 'Cheap Shot', kind: 'enemy', cooldown: 3, range: 1, desc: '+4 damage.' },
  },
  harpooner: {
    key: 'harpooner', name: 'Harpooner', side: 'enemy', glyph: '⚓',
    hp: 20, atk: 9, def: 1, move: 4, range: 3, minRange: 2, speed: 7,
    color: '#6a040f', trim: '#ffba08', weapon: 'harpoon',
    desc: 'Throws barbed harpoons from the shallows.',
    ability: { name: 'Barbed Throw', kind: 'enemy', cooldown: 3, range: 4, desc: 'Long throw, +3 damage.' },
  },
  brute: {
    key: 'brute', name: 'Coral Brute', side: 'enemy', glyph: '♜',
    hp: 40, atk: 12, def: 3, move: 3, range: 1, minRange: 1, speed: 4,
    color: '#370617', trim: '#e85d04', weapon: 'maul',
    desc: 'A walking reef of scar tissue and coral plate. Very slow, very final.',
    ability: { name: 'Reef Slam', kind: 'enemy', cooldown: 4, range: 1, desc: 'Crushing blow, +7 damage.' },
  },
  hexer: {
    key: 'hexer', name: 'Eel Hexer', side: 'enemy', glyph: 'ϟ',
    hp: 19, atk: 10, def: 1, move: 4, range: 3, minRange: 1, speed: 9,
    color: '#3a0ca3', trim: '#4cc9f0', weapon: 'eelstaff',
    desc: 'Bottles lightning in eel-skin flasks and throws it at people.',
    ability: { name: 'Storm Flask', kind: 'tile', cooldown: 4, range: 3, desc: 'Splash lightning.' },
    wades: true,
  },
  captain: {
    key: 'captain', name: 'Captain Vex', side: 'enemy', glyph: '☠',
    hp: 46, atk: 13, def: 4, move: 5, range: 1, minRange: 1, speed: 11,
    color: '#10002b', trim: '#ff0a54', weapon: 'sabre',
    desc: 'The banner-thief herself. Fast, armoured, and furious.',
    ability: { name: 'Executioner', kind: 'enemy', cooldown: 3, range: 2, desc: 'Ruthless strike, +6 damage.' },
  },
};

export const PLAYER_ROSTER = ['knight', 'archer', 'mage', 'lancer', 'cleric', 'scout'];

export const DIFFICULTIES = {
  story:  { key: 'story',  label: 'Story',  enemyHp: 0.8,  enemyAtk: -2, desc: 'A gentle tide. Learn the ropes.' },
  normal: { key: 'normal', label: 'Normal', enemyHp: 1.0,  enemyAtk: 0,  desc: 'The intended campaign.' },
  hard:   { key: 'hard',   label: 'Hard',   enemyHp: 1.25, enemyAtk: 2,  desc: 'Raiders hit like a storm surge.' },
};
