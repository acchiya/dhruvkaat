// ============================================================
//  GAME DATA: tweak numbers here, no engine code needed.
// ============================================================

window.PLAYER = { hp: 7, speed: 220, jump: 520, doubleJump: true, dashSpeed: 560, dashMs: 180, dashCd: 650 };

// kind: melee | throw.  anim: how the attack looks (jab | combo | whip | smash).  hitDelay: ms from button to hit
window.WEAPONS = {
  fists:  { name: 'Fists',         icon: 'W0', kind: 'melee', anim: 'jab',   dmg: 1, range: 36, cd: 350 },
  gloves: { name: 'Boxing Gloves', icon: 'W1', kind: 'melee', anim: 'combo', dmg: 1, range: 40, cd: 170 },
  belt:   { name: 'Belt',          icon: 'W2', kind: 'melee', anim: 'whip',  dmg: 1, range: 100, cd: 450, hitDelay: 90 },
  sabal:  { name: 'Sabal',         icon: 'W3', kind: 'melee', anim: 'smash', dmg: 3, range: 56, cd: 750, knock: 420, hitDelay: 170 },
  hammer: { name: 'Hammer',        icon: 'W6', kind: 'throw', dmg: 2 },
};
window.WEAPON_ORDER = ['fists', 'gloves', 'belt', 'sabal', 'hammer'];

// Companions: not weapons. Once won they are always with Dhruv, can't be hurt or stolen.
window.PETS = {
  cat:    { name: 'Pet Cat',      icon: 'W4', dmg: 0.5, cd: 350, reach: 34, notice: 110, speed: 250 }, // walks, bites close enemies (fists speed)
  healer: { name: 'Fairy Healer', icon: 'W5', heal: 1, cd: 7000, perLevel: 3 },                       // heals when hurt, limited per level
};
window.itemInfo = id => WEAPONS[id] || PETS[id];

// Regular enemies + minions.  ai: see LevelScene.updateEnemy
window.ENEMIES = {
  bobba:   { name: 'Bobba',   sprite: 'N1', w: 40, h: 60, hp: 3, contact: 0, ai: 'bobba', speed: 40 },
  monkey:  { name: 'Monkey',  sprite: 'N2', w: 40, h: 34, hp: 2, contact: 1, ai: 'monkey', speed: 170 },
  gayansh: { name: 'Gayansh', sprite: 'N3', w: 40, h: 60, hp: 3, contact: 0, ai: 'gayansh', speed: 60 },
  aunty:   { name: 'Aunty',   sprite: 'N4', w: 46, h: 68, hp: 1, invulnerable: true, contact: 1, ai: 'aunty' },
  cat:     { name: 'Cat',     sprite: 'M1', w: 32, h: 24, hp: 1, contact: 1, ai: 'chaser', speed: 150 },
  warrior: { name: 'Warrior', sprite: 'M3', w: 46, h: 66, hp: 1, contact: 1, ai: 'melee', dmg: 1, speed: 110, range: 50, windup: 350, cd: 1100 },
  fairy:   { name: 'Fairy',   sprite: 'M4', w: 40, h: 47, hp: 1, ai: 'fairy', fly: true },
};

// Bosses. `mini` = stats when met inside the level, `boss` = phase-1 stats in the arena.
// The boss fight opens with the power-up animation; `phase2` = powered-up behaviour for the whole fight
// (mini versions in the level are never powered up).
window.BOSSES = {
  yeti: {
    name: 'YETI', sprite: 'G1', ai: 'melee', speed: 90, range: 64, windup: 450, cd: 1200,
    mini: { hp: 3, dmg: 1 }, boss: { hp: 14, dmg: 2 },        // 2nd boss
    prop: 'P1', powerText: '*eats chicken*',
    phase2: { speed: 150, windup: 260, special: 'slam', specialCd: 4000 },
  },
  choco: {
    name: 'CHOCO', sprite: 'G2', ai: 'melee', speed: 100, range: 105, windup: 420, cd: 1100,
    mini: { hp: 2, dmg: 2 }, boss: { hp: 16, dmg: 2 },        // 3rd boss
    prop: 'P2', powerText: '*drinks beer*',
    phase2: { speed: 150, range: 140, windup: 280, cd: 800 },
  },
  bldc: {
    name: 'BLDC', sprite: 'G3', ai: 'melee', speed: 85, range: 70, windup: 550, cd: 1300,
    mini: { hp: 2, dmg: 2 }, boss: { hp: 12, dmg: 2 },        // 1st boss
    prop: 'P3', powerText: '*SABAL! come to me*',
    phase2: { speed: 110, special: 'lightning', specialCd: 2500 },
  },
  meow: {
    name: 'MEOW', sprite: 'G4', ai: 'summon', speed: 90, minion: 'cat', maxMinions: 2, cd: 3000,
    mini: { hp: 2, dmg: 2 }, boss: { hp: 18, dmg: 3 },
    prop: 'P4', powerText: '*drinks White Monster, feeds the cat*',
    phase2: { speed: 170, onPhase2: 'mount', special: 'swarm', specialCd: 5000, maxMinions: 6 },
  },
  tharki: {
    name: 'THARKI', sprite: 'G5', ai: 'summon', speed: 90, minion: 'warrior', maxMinions: 1, cd: 4000,
    mini: { hp: 1, dmg: 1 }, boss: { hp: 20, dmg: 3 },
    prop: 'P5', powerText: '*swipes right. a lot.*',
    phase2: { onPhase2: 'squad', special: 'squad', specialCd: 9000 },
  },
  tyagi: {
    name: 'TYAGI', sprite: 'G6', ai: 'throw', speed: 80, cd: 1800,
    mini: { hp: 2, dmg: 1 }, boss: { hp: 24, dmg: 3 },
    prop: 'P6', powerText: '*drinks beer*',
    phase2: { cd: 1100, special: 'slam', specialCd: 3500 },
  },
};

// Level order. map: position on the campus map image (F2, in its own pixels).
// look: which college look (ground, props, colours) the level uses, see THEMES in theme.js
window.LEVELS = [
  { name: 'Deltech',           bg: 'L3', look: 2, boss: 'bldc',   reward: 'sabal',  map: [550, 240] },
  { name: 'Library',           bg: 'L1', look: 0, boss: 'yeti',   reward: 'gloves', map: [1030, 415] },
  { name: 'Sports Complex',    bg: 'L2', look: 1, boss: 'choco',  reward: 'belt',   map: [1470, 400] },
  { name: 'Design Department', bg: 'L4', look: 3, boss: 'meow',   reward: 'cat',    map: [1120, 270] },
  { name: 'Girls Hostel',      bg: 'L5', look: 4, boss: 'tharki', reward: 'healer', map: [520, 795] },
  { name: 'Aryabhatta Hostel', bg: 'L6', look: 5, boss: 'tyagi',  reward: 'hammer', map: [330, 560] },
];
window.LEVEL7 = { name: '??? (coming soon)', map: [870, 555] };
// Road waypoints between stops (campus map pixels): MAP_ROUTE[i] leads from stop i to stop i+1
window.MAP_ROUTE = [
  [[680, 185], [900, 165], [950, 250], [960, 370]],     // Deltech → Library (road under Twin Tower, down past the Library)
  [[1170, 445], [1320, 425]],                          // Library → Sports Complex
  [[1260, 330], [1190, 250]],                          // Sports Complex → Design Dept (east road)
  [[1010, 330], [960, 600], [720, 690], [580, 745]],   // Design Dept → Girls Hostel
  [[455, 725], [390, 640]],                            // Girls Hostel → Aryabhatta
  [[470, 500], [640, 545]],                            // Aryabhatta → OAT (level 7)
];

// How many of each regular enemy per level. They are scattered randomly (but the same every
// time for a given level) along the run, at least MIN_GAP apart; Bobbas only in the second half.
window.LEVEL_ENEMIES = { mini: 3, monkey: 2, gayansh: 2, aunty: 3, bobba: 2 };
window.ENEMY_MIN_GAP = 260;

window.TEXT = {
  title: 'DHRUVKAAT',                 // #T9
  aunty: ['#T31 Aunty line 1', '#T32 Aunty line 2', '#T33 Aunty line 3'],
  bobba: 'Bobba sent you back!',
  hug: '*HUG*',
  gameOver: 'Dhruv fainted',          // #T11
};
