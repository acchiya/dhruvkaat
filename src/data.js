// ============================================================
//  GAME DATA: tweak numbers here, no engine code needed.
// ============================================================

window.PLAYER = { invulnMs: 1100, hp: 10, speed: 220, jump: 520, doubleJump: true, dashSpeed: 560, dashMs: 180, dashCd: 650 };

// kind: melee | throw.  anim: how the attack looks (jab | combo | whip | smash).  hitDelay: ms from button to hit
window.WEAPONS = {
  fists:  { name: 'Fists',         icon: 'W0', kind: 'melee', anim: 'jab',   dmg: 1, range: 36, cd: 350 },
  gloves: { name: 'Boxing Gloves', icon: 'W1', kind: 'melee', anim: 'combo', dmg: 1, range: 40, cd: 250 },
  belt:   { name: 'Belt',          icon: 'W2', kind: 'melee', anim: 'whip',  dmg: 2, range: 100, cd: 550, hitDelay: 90 },
  sabal:  { name: 'Sabal',         icon: 'W3', kind: 'melee', anim: 'smash', dmg: 3, range: 56, cd: 900, knock: 420, hitDelay: 170 },
  hammer: { name: 'Hammer',        icon: 'W6', kind: 'throw', dmg: 2 },
};
window.WEAPON_ORDER = ['fists', 'gloves', 'belt', 'sabal', 'hammer'];

// Companions: not weapons. Once won they are always with Dhruv, can't be hurt or stolen.
window.PETS = {
  // cat: walks; leaps on a regular enemy near Dhruv, holds + chews it for chewMs, then it's dead; rests restMs after.
  //      Hunts monkeys first (from monkeyNotice px) and monkeys flee from it. Bosses / minis: just bites (dmg, fist speed).
  cat:    { name: 'Pet Cat',      icon: 'W4', dmg: 0.5, cd: 350, reach: 34, notice: 110, speed: 250, chewMs: 2000, restMs: 5000, monkeyNotice: 320 },
  healer: { name: 'Fairy Healer', icon: 'W5', heal: 1, cd: 7000, perLevel: 3 },                       // heals when hurt, limited per level
};
window.itemInfo = id => WEAPONS[id] || PETS[id];

// Regular enemies + minions.  ai: see LevelScene.updateEnemy
window.ENEMIES = {
  bobba:   { name: 'Bobba',   sprite: 'N1', w: 40, h: 60, hp: 3, contact: 0, ai: 'bobba', speed: 40 },
  monkey:  { name: 'Monkey',  sprite: 'N2', w: 40, h: 34, hp: 2, contact: 1, ai: 'monkey', speed: 170 },
  gayansh: { name: 'Gayansh', sprite: 'N3', w: 40, h: 60, hp: 3, contact: 0, ai: 'gayansh', speed: 60 },
  aunty:   { name: 'Aunty',   sprite: 'N4', w: 46, h: 68, hp: 1, invulnerable: true, contact: 1, ai: 'aunty' },
  cat:     { name: 'Cat',     sprite: 'M1', w: 32, h: 24, hp: 1, contact: 1, ai: 'cat', speed: 150 },
  warrior: { name: 'Warrior', sprite: 'M3', w: 46, h: 66, hp: 1, contact: 1, ai: 'melee', dmg: 1, speed: 110, range: 50, windup: 350, cd: 1100 },
  fairy:   { name: 'Fairy',   sprite: 'M4', w: 40, h: 47, hp: 1, ai: 'fairy', fly: true },
};

// Meow's 4 kinds of cat, each attacks differently. A swarm brings kinds that aren't out yet first.
// sprite: M1_<kind>.png if you draw one, otherwise M1 tinted.  All numbers in px, px/s or ms.
window.CAT_KINDS = {
  pounce:  { name: 'Pouncer',   tint: 0xffb070, speed: 150, leapRange: 140, cd: 1400 },              // runs in, leaps at you
  spit:    { name: 'Spitter',   tint: 0x9fe08a, speed: 110, keep: 220, cd: 2000 },                    // keeps away, spits hairballs
  scratch: { name: 'Scratcher', tint: 0xb8b8d8, speed: 130, range: 90, windup: 420, lunge: 430, cd: 1500 }, // crouch, then claw lunge
  yowl:    { name: 'Yowler',    tint: 0xe8a0e8, speed: 90, keep: 280, cd: 3000, wave: 270 },          // yowls a ground wave: jump it
};

// standable: Dhruv can land on its head and stand there (no touch damage, carried along)
// Bosses. `mini` = stats when met inside the level, `boss` = phase-1 stats in the arena.
// The boss fight opens with the power-up animation; `phase2` = powered-up behaviour for the whole fight
// (mini versions in the level are never powered up).
window.BOSSES = {
  yeti: {
    name: 'YETI', sprite: 'G1', standable: true, ai: 'melee', speed: 90, range: 64, windup: 450, cd: 1200,
    mini: { hp: 3, dmg: 1 }, boss: { hp: 40, dmg: 2 },        // 2nd boss
    prop: 'P1', powerText: '*eats chicken*',
    phase2: { speed: 150, windup: 260, special: 'slam', specialCd: 4000 },
  },
  choco: {
    name: 'CHOCO', sprite: 'G2', ai: 'melee', speed: 100, range: 105, windup: 420, cd: 1100,
    mini: { hp: 2, dmg: 2 }, boss: { hp: 50, dmg: 2 },        // 3rd boss
    prop: 'P2', powerText: '*drinks beer*',
    phase2: { speed: 150, range: 140, windup: 280, cd: 800 },
  },
  bldc: {
    name: 'BLDC', sprite: 'G3', standable: true, ai: 'melee', speed: 85, range: 70, windup: 550, cd: 1300,
    mini: { hp: 2, dmg: 2 }, boss: { hp: 30, dmg: 1 },        // 1st boss: teaches
    prop: 'P3', powerText: '*SABAL! come to me*',
    powerFx: 'sabalDrop', powerMs: 3400,          // sabal falls from the sky, he pulls it out of the ground, powers up
    phase2: { speed: 110, range: 115, windup: 600, special: 'lightning', specialCd: 4000, warnMs: 900 },   // swings the big sabal
  },
  meow: {
    name: 'MEOW', sprite: 'G4', ai: 'summon', speed: 90, minion: 'cat', maxMinions: 2, cd: 3000,
    catBreakMs: 4000,                                  // after you kill ALL his cats, no new cats for this long
    mini: { hp: 2, dmg: 2 }, boss: { hp: 55, dmg: 3 },        // 4th boss
    prop: 'P4', powerText: '*drinks White Monster, feeds the cat*',
    phase2: { speed: 170, onPhase2: 'mount', special: 'swarm', specialCd: 5000, maxMinions: 4 },
  },
  tharki: {
    name: 'THARKI', sprite: 'G5', ai: 'summon', speed: 90, minion: 'warrior', maxMinions: 1, cd: 4000,
    mini: { hp: 1, dmg: 1 }, boss: { hp: 65, dmg: 2 },        // 5th boss
    prop: 'P5', powerText: '*swipes right. a lot.*',
    phase2: { onPhase2: 'squad', special: 'squad', specialCd: 12000 },
  },
  tyagi: {
    name: 'TYAGI', sprite: 'G6', ai: 'throw', speed: 80, cd: 1800,
    mini: { hp: 2, dmg: 1 }, boss: { hp: 80, dmg: 3 },        // 6th boss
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
// Meow's rideable cat: display scale, and where the saddle seat is in a frame (frame px, art facing left)
window.MOUNT = { scale: 1.35, seatX: 8, seatY: 83, walkSpeed: 0.55 };   // walkSpeed: Meow waddles in at 55%, sprints away at full
window.RULES = {
  hugMash: 5,              // presses to escape Gayansh's hug
  monkeyStealMs: 12000,    // time to kill the monkey before it escapes with your weapon
  checkpointAt: 0.5,       // checkpoint flag (refills hearts once + respawn point) at this fraction of the level
};

window.TEXT = {
  title: 'DHRUVKAAT',                 // #T9
  aunty: ['#T31 Aunty line 1', '#T32 Aunty line 2', '#T33 Aunty line 3'],
  bobba: 'Bobba sent you back!',
  hug: '*HUG*',
  gameOver: 'Dhruv ka kaat gaya',     // #T11
};
