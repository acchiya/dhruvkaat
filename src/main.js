const VW = 800, VH = 480, GROUND_Y = 420, LEVEL_LEN = 4800, ARENA_W = 800;

// ---------- Save (per browser) ----------
const SAVE_KEY = 'dhruvkaat-save-v1';
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && Array.isArray(s.weapons)) {
      if (!s.v) { const m = { 0: 1, 1: 2, 2: 0 }; s.cleared = s.cleared.map(i => m[i] ?? i); s.v = 2; }  // old order: Library, Sports, Deltech
      return s;
    }
  } catch (e) { }
  return { v: 2, cleared: [], weapons: ['fists'] };
}
function writeSave(s) { if (testMode()) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { } }

// Test mode: every level open + every weapon, nothing is saved. Toggle with T on the map (or open ?test in the URL).
const TEST_KEY = 'dhruvkaat-test';
let TEST = /[?&]test\b/.test(location.search);
try { TEST = TEST || localStorage.getItem(TEST_KEY) === '1'; } catch (e) { }
function testMode() { return TEST; }
function setTestMode(on) { TEST = on; try { on ? localStorage.setItem(TEST_KEY, '1') : localStorage.removeItem(TEST_KEY); } catch (e) { } }

function sfx(scene, code, cfg) {
  const key = scene.cache.audio.exists(code) ? code : code + '_def';
  if (scene.cache.audio.exists(key)) scene.sound.play(key, { volume: 0.6, ...cfg });
}
function music(scene, code) {
  scene.sound.stopAll();
  if (scene.cache.audio.exists(code)) scene.sound.play(code, { loop: true, volume: 0.4 });
}
const TXT = (size, color = '#fff') => ({ fontFamily: 'monospace', fontSize: size, color, stroke: '#000', strokeThickness: 4 });

// =====================================================================
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.load.on('loaderror', () => { });
    IMAGES.forEach(a => {
      const url = `assets/images/${a.code}.${a.ext || 'png'}?v=${Date.now()}`;   // always the newest file
      if (a.sheet) this.load.spritesheet(a.code, url, a.sheet); else this.load.image(a.code, url);
    });
    AUDIO.forEach(a => {
      this.load.audio(a.code, `assets/audio/${a.code}.mp3`);
      if (a.def) this.load.audio(a.code + '_def', `assets/audio/default/${a.code}.ogg`);
    });
  }
  create() {
    this.registry.set('loaded', new Set(IMAGES.filter(a => this.textures.exists(a.code)).map(a => a.code)));
    makeThemeTextures(this);
    const ph = new Set();
    IMAGES.forEach(a => { if (!this.textures.exists(a.code) && !a.extra) { makePlaceholder(this, a); if (!a.art) ph.add(a.code); } });
    this.registry.set('placeholders', ph);
    makeFxTextures(this);
    const k = 'A1';
    if (this.textures.get(k).frameTotal > 2) {
      const f = (s, e) => this.anims.generateFrameNumbers(k, { start: s, end: e });
      this.anims.create({ key: 'idle', frames: f(0, 2), frameRate: 3, repeat: -1 });
      this.anims.create({ key: 'run', frames: f(3, 6), frameRate: 10, repeat: -1 });
      this.anims.create({ key: 'jumpUp', frames: [{ key: k, frame: 8 }] });
      this.anims.create({ key: 'fall', frames: [{ key: k, frame: 9 }] });
      if (this.textures.get(k).frameTotal > 11) this.anims.create({ key: 'duck', frames: [{ key: k, frame: 10 }] });
    }
    // strips: cut a hand-drawn PNG of any resolution into frames (frame shape = w:h from the manifest)
    IMAGES.filter(a => a.strip && this.registry.get('loaded').has(a.code)).forEach(a => {
      const tex = this.textures.get(a.code), src = tex.getSourceImage();
      const fh = src.height, fw = Math.round(fh * a.w / a.h), n = Math.max(1, Math.round(src.width / fw));
      if (n > 1) { for (let i = 0; i < n; i++) tex.add(i, 0, i * fw, 0, Math.min(fw, src.width - i * fw), fh); tex.firstFrame = 0; }
    });
    IMAGES.filter(a => a.anim && this.textures.get(a.code).frameTotal > 2).forEach(a =>
      this.anims.create({ key: 'anim_' + a.code, frames: this.anims.generateFrameNumbers(a.code, a.seq ? { frames: a.seq } : {}), frameRate: a.anim, repeat: a.once ? 0 : -1 }));
    this.registry.set('save', loadSave());
    this.scene.launch('Touch');                     // mobile joystick overlay (hidden on desktop)
    this.scene.start('Title');
  }
}

// =====================================================================
class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(0, 0, 'L1').setOrigin(0).setDisplaySize(VW, VH);
    this.add.image(0, 0, 'fx_vignette').setOrigin(0).setDisplaySize(VW, VH);
    if (this.registry.get('loaded').has('F1')) this.add.image(VW / 2, 150, 'F1').setDisplaySize(400, 100);   // logo replaces the text title
    else { this.add.image(VW / 2, 120, 'F1').setDisplaySize(400, 100); this.add.text(VW / 2, 200, TEXT.title, TXT(36, '#ffd27a')).setOrigin(0.5); }
    const go = this.add.text(VW / 2, 270, TOUCH_ON ? 'Tap to start' : 'Press ENTER  /  A', TXT(20)).setOrigin(0.5);
    this.input.once('pointerup', () => { if (TOUCH_ON) this.scene.start('Map'); });
    this.tweens.add({ targets: go, alpha: 0.4, yoyo: true, repeat: -1, duration: 700 });
    if (!TOUCH_ON) this.add.text(VW / 2, 385, CONTROLS_HELP, TXT(12, '#ccc')).setOrigin(0.5);
    else this.add.text(VW / 2, 360, 'Left thumb: move (drag anywhere on the left)\nRight thumb: JUMP · HIT · DASH · ⇄ switch weapon\n⛶ full screen   II pause', TXT(14, '#ccc')).setOrigin(0.5).setAlign('center');
    this.ctl = new Controls(this);
  }
  update() { this.ctl.poll(); if (this.ctl.pressed('confirm')) this.scene.start('Map'); }
}

// =====================================================================
class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }
  init(d) { this.focus = d && d.level; }
  create() {
    music(this, 'S11');
    this.cameras.main.setBackgroundColor('#0d1a0d');
    const save = this.registry.get('save');
    const map = this.add.image(VW / 2, VH / 2, 'F2');
    const sc = Math.min(VW / map.width, (VH - 40) / map.height);
    map.setScale(sc).setY((VH - 40) / 2);
    const ox = VW / 2 - map.width * sc / 2, oy = (VH - 40) / 2 - map.height * sc / 2;
    const P = ([x, y]) => ({ x: ox + x * sc, y: oy + y * sc });
    const stops = [...LEVELS.map(l => P(l.map)), P(LEVEL7.map)];
    this.stops = stops;

    // Path: dark outline + dashed gold line
    const g = this.add.graphics();
    for (let i = 0; i < stops.length - 1; i++) {
      const pts = [stops[i], ...(MAP_ROUTE[i] || []).map(P), stops[i + 1]].map(q => new Phaser.Math.Vector2(q.x, q.y));
      const curve = new Phaser.Curves.Spline(pts);
      const n = Math.max(8, Math.floor(curve.getLength() / 6));
      const sp = curve.getSpacedPoints(n);
      g.lineStyle(7, 0x2b1a0a, 0.75);
      for (let j = 0; j < sp.length - 1; j++) g.lineBetween(sp[j].x, sp[j].y, sp[j + 1].x, sp[j + 1].y);
      g.lineStyle(3, save.cleared.includes(i) ? 0xffd27a : 0xdddddd, 1);
      for (let j = 0; j < sp.length - 1; j += 2) g.lineBetween(sp[j].x, sp[j].y, sp[j + 1].x, sp[j + 1].y);
    }
    // Stops
    this.unlocked = i => i < LEVELS.length && (testMode() || i === 0 || save.cleared.includes(i - 1) || save.cleared.includes(i));
    stops.forEach((s, i) => {
      const cleared = save.cleared.includes(i), open = this.unlocked(i);
      const col = cleared ? 0x2ecc71 : open ? 0xffd27a : 0x666666;
      this.add.circle(s.x, s.y, 11, 0x000000, 0.7);
      const c = this.add.circle(s.x, s.y, 8, col).setStrokeStyle(2, 0xffffff);
      if (open) this.add.circle(s.x, s.y, 22, 0xffffff, 0.001).setInteractive({ useHandCursor: true })   // tap a stop: select, tap again: play
        .on('pointerup', () => { if (this.cursor === i) this.enter(); else this.moveTo(i); });
      if (open && !cleared) this.tweens.add({ targets: c, scale: 1.3, yoyo: true, repeat: -1, duration: 500 });
      this.add.text(s.x, s.y, i === 6 ? '?' : cleared ? '✓' : String(i + 1), TXT(11)).setOrigin(0.5);
    });

    let start = 0;
    for (let i = 0; i < LEVELS.length; i++) if (this.unlocked(i)) start = i;
    if (this.focus !== undefined && this.unlocked(this.focus)) start = this.focus;   // e.g. the level Dhruv just died in
    this.cursor = start;
    this.dhruv = this.add.sprite(0, 0, 'A1', 0).setDisplaySize(30, 40).setOrigin(0.5, 1);
    this.info = this.add.text(VW / 2, VH - 20, '', TXT(14)).setOrigin(0.5);
    this.moveTo(start, true);
    if (!testMode()) this.add.text(VW - 8, 8, 'T: test mode', TXT(11, '#bbb')).setOrigin(1, 0);
    if (testMode()) {
      this.add.rectangle(VW / 2, 14, VW, 26, 0x8b0000, 0.85);
      this.add.text(VW / 2, 14, 'TEST MODE · all levels + weapons · nothing saved · 1-6 jump to level · T to turn off', TXT(12, '#fff')).setOrigin(0.5);
    }

    this.ctl = new Controls(this);
    // T toggles test mode; 1-6 (top row or numpad) pick a level. Uses ev.key so Caps Lock / numpad work too.
    this.input.keyboard.on('keydown', ev => {
      const k = (ev.key || '').toLowerCase();
      if (k === 't') { setTestMode(!testMode()); this.scene.restart(); return; }
      const m = /^(?:Digit|Numpad)([1-6])$/.exec(ev.code || ''), n = m ? +m[1] - 1 : '123456'.indexOf(k);
      if (n < 0) return;
      if (this.unlocked(n)) { this.picked = n; this.moveTo(n); this.time.delayedCall(250, () => this.scene.start('Level', { level: n })); }
      else this.flash(`Level ${n + 1} is locked. Press T for test mode to open every level.`);
    });
  }
  update() {
    const c = this.ctl; c.poll();
    if (c.pressed('right')) this.step(1);
    if (c.pressed('left')) this.step(-1);
    if (c.pressed('confirm')) this.enter();
    if (c.pressed('back')) this.scene.start('Title');
  }
  step(d) {
    if (this.picked !== undefined) return;            // a level number was just pressed
    const n = this.cursor + d;
    if (n >= 0 && n < LEVELS.length && this.unlocked(n)) { this.moveTo(n); sfx(this, 'S13', { volume: 0.3 }); }
  }
  moveTo(i, instant) {
    this.cursor = i;
    const s = this.stops[i];
    if (instant) this.dhruv.setPosition(s.x, s.y - 8);
    else this.tweens.add({ targets: this.dhruv, x: s.x, y: s.y - 8, duration: 300 });
    const L = LEVELS[i], B = BOSSES[L.boss], save = this.registry.get('save');
    this.info.setText(`Level ${i + 1}: ${L.name}  ·  Boss: ${B.name}  ·  Reward: ${itemInfo(L.reward).name}` +
      (save.cleared.includes(i) ? '  ✓' : '') + (TOUCH_ON ? '   [tap again / JUMP]' : '   [ENTER]'));
  }
  enter() { this.scene.start('Level', { level: this.cursor }); }
  flash(text) {
    if (this.note) this.note.destroy();
    this.note = this.add.text(VW / 2, VH - 48, text, TXT(13, '#ff9a9a')).setOrigin(0.5);
    this.tweens.add({ targets: this.note, alpha: 0, delay: 1800, duration: 400 });
  }
}

// =====================================================================
class LevelScene extends Phaser.Scene {
  constructor() { super('Level'); }
  init(d) { this.levelIndex = d.level; this.L = LEVELS[d.level]; this.B = BOSSES[this.L.boss]; this.fromCheckpoint = !!d.checkpoint; }

  create() {
    const L = this.L, W = LEVEL_LEN + ARENA_W;
    this.save = this.registry.get('save');
    const have = testMode() ? [...WEAPON_ORDER, ...Object.keys(PETS)] : this.save.weapons;
    this.owned = WEAPON_ORDER.filter(w => w === 'fists' || have.includes(w));
    this.pets = Object.keys(PETS).filter(k => have.includes(k));
    this.weapon = this.owned[this.owned.length - 1];
    // The scene object is reused between runs: reset everything that belongs to one run
    this.arenaOn = false; this.bobbaUsed = false; this.boss = null; this.bossBar = null; this.teleportTo = undefined;
    this.hammerOut = null; this.usedX = []; this.spots = null; this.wasGround = false; this.cpDone = false; this.standingOn = null;
    this.events.off('resume');
    music(this, 'S7');

    this.gt = 0; this.paused = false;
    this.physics.world.setBounds(0, 0, W, VH, true, true, false, false); // no floor: pits are real
    this.add.image(0, 0, L.bg).setOrigin(0).setScrollFactor(0).setDisplaySize(VW, VH);
    const v = L.look;                                // college look of this place
    makeCampusParallax(this, v);
    this.pxMid = this.add.tileSprite(0, 0, VW, VH, 'px_mid_c' + v).setOrigin(0).setScrollFactor(0);
    this.pxNear = this.add.tileSprite(0, 0, VW, VH, 'px_near_c' + v).setOrigin(0).setScrollFactor(0).setAlpha(0.92);
    this.buildWorld(W);
    this.add.text(LEVEL_LEN - 60, GROUND_Y - 120, 'BOSS →', TXT(20, '#ff6b6b')).setDepth(3);

    // Player
    const p = this.player = this.physics.add.sprite(80, GROUND_Y - 40, 'A1');
    p.setCollideWorldBounds(true).setMaxVelocity(800, 1000).setDepth(5);
    this.facing = 1; this.hp = PLAYER.hp; this.jumps = 0; this.invulnUntil = 0; this.knockUntil = 0;
    this.dashUntil = 0; this.dashReady = 0; this.nextAttack = 0; this.ducking = false; this.dead = false;
    this.grabbedBy = null; this.pullX = 0; this.hammerOut = null;
    this.lastGround = 0; this.jumpBuf = 0; this.wallDir = 0; this.wallUntil = 0; this.dropUntil = 0; this.safeX = 80;
    this.setPlayerBody();
    const oneWay = (o, pl) => o.body.velocity.y >= 0 && o.body.prev.y + o.body.height <= pl.body.top + 4 && !(o === this.player && this.gt < this.dropUntil);
    this.physics.add.collider(p, this.solids);
    this.physics.add.collider(p, this.ledges, null, oneWay);
    // moving platforms: one-way, generous tolerance because they move under you
    this.physics.add.collider(p, this.movers, null, (o, m) => o.body.prev.y + o.body.height <= m.body.top + 8 && o.body.velocity.y >= -1 && this.gt >= this.dropUntil);

    // Groups
    this.enemies = this.physics.add.group();
    this.enemyShots = this.physics.add.group({ allowGravity: false });
    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.collider(this.enemies, this.ledges, null, oneWay);
    this.physics.add.overlap(p, this.enemies, (pl, e) => this.touchEnemy(e));
    this.physics.add.overlap(p, this.enemyShots, (pl, s) => { if (s.active) { this.hurtPlayer(s.dmg, s); if (!s.wave) s.destroy(); } });

    // Spawn level content
    this.placeEnemies();
    this.makeCheckpoint();
    if (this.fromCheckpoint) {                                   // retry after dying past the flag
      p.setPosition(this.cpX, this.groundY(this.cpX) - 40); this.safeX = this.cpX; this.cpDone = true;
      this.cpSign.setText('✓'); this.flag.setAlpha(1);
    }
    this.makePets();

    // Camera + atmosphere
    this.cameras.main.setBounds(0, 0, LEVEL_LEN + ARENA_W, VH).startFollow(p, true, 0.12, 0.12);
    this.add.image(0, 0, 'fx_vignette').setOrigin(0).setScrollFactor(0).setDisplaySize(VW, VH).setDepth(90);
    this.cameras.main.fadeIn(300);

    // Input
    this.ctl = new Controls(this);
    this.input.on('pointerdown', () => !this.paused && !TOUCH_ON && this.attack());   // click-to-attack is desktop only
    this.events.on('resume', () => { this.paused = false; this.ctl.sync(); this.sound.resumeAll(); });
    if (this.input.gamepad) this.input.gamepad.on('disconnected', () => this.openPause());

    this.makeHud();
    this.setWeapon(this.weapon);
    this.banner(`Level ${this.levelIndex + 1}: ${L.name}`);
  }

  // Scatter regular enemies along the run: one per evenly spaced slot (randomly jittered),
  // types shuffled per level; Bobbas only take slots in the second half.
  placeEnemies() {
    const r = rng(this.levelIndex * 977 + 3), list = [];
    Object.entries(LEVEL_ENEMIES).forEach(([k, n]) => { for (let i = 0; i < n; i++) list.push(k); });
    const from = 700, to = LEVEL_LEN - 250, step = (to - from) / list.length;
    const xs = list.map((_, j) => from + (j + 0.2 + r() * 0.6) * step);
    const free = xs.map((_, j) => j), take = pred => { const c = free.filter(j => pred(xs[j])); const j = c[Math.floor(r() * c.length)]; free.splice(free.indexOf(j), 1); return xs[j]; };
    const half = (from + to) / 2, placed = [];
    list.filter(k => k === 'bobba').forEach(k => placed.push([k, take(x => x > half)]));
    list.filter(k => k !== 'bobba').sort(() => r() - 0.5).forEach(k => placed.push([k, take(() => true)]));
    this.placing = true; let lines = 0;
    placed.forEach(([k, x]) => {
      if (k === 'mini') this.spawnBoss(x, false);
      else { const e = this.spawnEnemy(k, x); if (k === 'aunty') e.line = TEXT.aunty[lines++ % TEXT.aunty.length]; }
    });
    this.placing = false;
  }

  // Mid-level checkpoint flag: refills hearts once and becomes the respawn point
  makeCheckpoint() {
    const want = LEVEL_LEN * RULES.checkpointAt;
    const x = this.cpX = (this.spots || []).filter(s => this.usedX.every(u => Math.abs(u - s) > 90)).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0] ?? want;
    const y = this.groundY(x);
    this.flag = this.add.image(x, y + 2, 'prop_flag').setOrigin(0.15, 1).setDepth(3).setAlpha(0.75);
    this.add.image(x + 6, y - 40, 'fx_glow').setScale(2.4).setTint(0xffc070).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(3);
    this.cpSign = this.add.text(x + 4, y - 64, 'CHECKPOINT', TXT(10, '#ffd27a')).setOrigin(0.5).setDepth(3);
  }
  checkCheckpoint() {
    if (this.cpDone || Math.abs(this.player.x - this.cpX) > 30) return;
    this.cpDone = true; this.safeX = this.cpX;
    this.hp = PLAYER.hp; this.updateHud(); sfx(this, 'S10');
    this.cpSign.setText('✓ saved'); this.say(this.player, '+♥', 900, '#ffd27a'); this.flag.setAlpha(1);
    this.banner('Checkpoint! Hearts refilled', 2200);
  }

  // ---------------- World ----------------
  buildWorld(W) {
    const T = genTerrain(this.levelIndex + 1, LEVEL_LEN, GROUND_Y);
    T.ground.push({ x0: LEVEL_LEN, x1: W, top: GROUND_Y });           // flat boss arena
    this.segs = T.ground;
    const HM = this.hm = buildHeightmap(T.ground, W, this.levelIndex + 1, LEVEL_LEN);
    const h = HM.h, res = HM.res, n = h.length, bottom = VH + 64;
    this.solids = this.physics.add.staticGroup();
    this.ledges = this.physics.add.staticGroup();
    const th = this.theme = THEMES[this.L.look];
    const own = this.registry.get('loaded'), tex = (code, k) => own.has(code) ? code : k + th.id;
    const tTop = tex('D1', 'gt_'), tFill = tex('D5', 'gf_'), tPlat = tex('D2', 'gp_');
    const r = rng(this.levelIndex * 31 + 7);

    // Physics: one static body per run of equal-height columns. Slope steps only collide from the top
    // (you walk up them); real faces (walls, cliffs, pit edges) collide from the side too.
    for (let i = 0; i < n;) {
      if (isNaN(h[i])) { i++; continue; }
      let j = i; while (j + 1 < n && h[j + 1] === h[i] && !HM.sharpAt[j + 1]) j++;
      const x0 = i * res, x1 = (j + 1) * res, top = h[i], lh = i > 0 ? h[i - 1] : NaN, rh = j + 1 < n ? h[j + 1] : NaN;
      const z = this.add.zone((x0 + x1) / 2, (top + bottom) / 2, x1 - x0, bottom - top);
      this.physics.add.existing(z, true); this.solids.add(z);
      const cc = z.body.checkCollision;
      cc.down = false; cc.left = isNaN(lh) || lh - top > 10; cc.right = isNaN(rh) || rh - top > 10;
      i = j + 1;
    }

    // Visuals: draw the ground into 800px canvas chunks following the heightmap
    const topImg = this.textures.get(tTop).getSourceImage(), fillImg = this.textures.get(tFill).getSourceImage();
    const CH = 800;
    for (let cx = 0; cx < W; cx += CH) {
      const key = `terrain_${cx}`;
      if (this.textures.exists(key)) this.textures.remove(key);
      const t = this.textures.createCanvas(key, CH, bottom), c = t.getContext();
      c.translate(-cx, 0);
      c.fillStyle = c.createPattern(fillImg, 'repeat');
      const i0 = Math.max(0, Math.floor(cx / res) - 1), i1 = Math.min(n, Math.ceil((cx + CH) / res) + 1);
      for (let i = i0; i < i1; i++) {
        if (isNaN(h[i])) continue;
        const x = i * res;
        c.fillRect(x, h[i] + 30, res, bottom - h[i]);
        c.drawImage(topImg, x % 32, 0, res, 32, x, h[i], res, 32);
        // shade exposed faces
        [[h[i - 1], x], [h[i + 1], x + res - 3]].forEach(([nb, ex]) => {
          const low = isNaN(nb) ? bottom : nb;
          if (low - h[i] > 10) { c.fillStyle = 'rgba(10,9,12,0.75)'; c.fillRect(ex, h[i] + 2, 3, low - h[i]); c.fillStyle = c.createPattern(fillImg, 'repeat'); }
        });
      }
      t.refresh();
      this.add.image(cx, 0, key).setOrigin(0).setDepth(2);
    }
    // pits: darken the gap
    for (let i = 0; i < n;) {
      if (!isNaN(h[i])) { i++; continue; }
      let j = i; while (j + 1 < n && isNaN(h[j + 1])) j++;
      this.add.tileSprite(i * res, VH - 120, (j - i + 1) * res, 120, 'fx_pit').setOrigin(0).setDepth(2);
      i = j + 1;
    }

    // props on flat-enough ground
    const flatAt = x => { const a = this.topAt(x - 12), b = this.topAt(x + 12), m = this.topAt(x); return m !== null && a !== null && b !== null && Math.abs(a - b) <= 3 ? m : null; };
    for (let x = 340; x < LEVEL_LEN; x += 50 + r() * 70) {
      const y = flatAt(x); if (y === null || r() < 0.35) continue;
      if (th.tufts && r() < 0.3) { this.add.image(x, y + 2, 'deco_grass').setOrigin(0.5, 1).setDepth(3).setAlpha(0.8).setCrop(0, 4, 40, 10); continue; }
      if (r() < th.trees * 0.4) { this.add.image(x, y + 6, 'deco_tree').setOrigin(0.5, 1).setScale(0.7 + r() * 0.4).setDepth(1).setFlipX(r() < 0.5); continue; }
      const k = th.deco[Math.floor(r() * th.deco.length)];
      const d = this.add.image(x, y + 2, 'prop_' + k).setOrigin(0.5, 1).setDepth(r() < 0.12 ? 6 : 3).setFlipX(r() < 0.5);
      if (d.depth === 6) d.setAlpha(0.85);
      if (k === 'lamp') { d.setDepth(1).setFlipX(false); this.add.image(x + 5, y - 82, 'fx_glow').setScale(3).setTint(0xffe7a8).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD).setDepth(1); }
    }
    T.plats.forEach(pl => {
      const w = pl.x1 - pl.x0;
      const z = this.add.zone(pl.x0 + w / 2, pl.top + 7, w, 14);
      this.physics.add.existing(z, true); this.ledges.add(z);
      this.add.tileSprite(pl.x0, pl.top, w, 16, tPlat).setOrigin(0).setDepth(3);
    });
    // moving platforms: static bodies moved by hand each frame (riders are carried in updateMovers)
    this.movers = this.physics.add.staticGroup();
    T.movers.forEach(m => {
      const pl = this.add.tileSprite(m.x + m.w / 2, m.y + 8, m.w, 16, tPlat).setDepth(3);
      this.physics.add.existing(pl, true); this.movers.add(pl);
      pl.body.setSize(m.w, 14); pl.body.updateFromGameObject();
      pl.home = { x: pl.x, y: pl.y }; pl.m = m; pl.period = 2 * Math.hypot(m.dx, m.dy) / m.speed * 1000;
      pl.arrow = this.add.text(pl.x, pl.y + 10, m.dy ? '⇅' : '⇆', TXT(10, '#ffd27a')).setOrigin(0.5, 0).setDepth(3).setAlpha(0.6);
    });
    // fireflies / dust motes in the lamplight
    for (let i = 0; i < 30; i++) {
      const x = r() * W, y = 120 + r() * 260;
      const f = this.add.image(x, y, 'fx_glow').setScale(0.3).setTint(0xffe7a8).setBlendMode(Phaser.BlendModes.ADD).setDepth(4);
      this.tweens.add({ targets: f, x: x + (r() - 0.5) * 120, y: y + (r() - 0.5) * 60, duration: 3000 + r() * 3000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: f, alpha: 0.15, duration: 600 + r() * 900, yoyo: true, repeat: -1 });
    }
  }
  updateMovers() {
    const p = this.player, pb = p.body;
    this.movers.getChildren().forEach(pl => {
      const ph = (1 - Math.cos(2 * Math.PI * this.gt / pl.period)) / 2;
      const tx = pl.home.x + pl.m.dx * ph, ty = pl.home.y + pl.m.dy * ph, dx = tx - pl.x, dy = ty - pl.y;
      const riding = Math.abs(pb.bottom - pl.body.top) < 6 && pb.right > pl.body.left + 2 && pb.left < pl.body.right - 2 && pb.velocity.y >= -1 && this.gt >= this.dropUntil;
      pl.setPosition(tx, ty); pl.body.updateFromGameObject();
      if (riding) { p.x += dx; p.y += dy; }
      pl.arrow.setPosition(pl.x, pl.y + 10);
    });
  }
  dust(x, y) {
    for (let i = 0; i < 10; i++) {
      const d = this.add.image(x + (Math.random() - 0.5) * 30, y - 4, 'fx_dot').setTint(0x8a7f74).setScale(0.5 + Math.random() * 0.6).setDepth(7);
      this.tweens.add({ targets: d, x: d.x + (Math.random() - 0.5) * 70, y: y - 20 - Math.random() * 30, alpha: 0, duration: 450 + Math.random() * 250, onComplete: () => d.destroy() });
    }
  }
  // Ground height under x (null = pit). Ledges are not counted.
  topAt(x) { const v = this.hm.h[Math.floor(x / this.hm.res)]; return v === undefined || isNaN(v) ? null : v; }
  clearPath(x, dir, dist) { for (let d = 16; d <= dist; d += 16) if (this.topAt(x + dir * d) === null) return false; return true; }
  onLedge() {
    const pb = this.player.body;
    return [...this.ledges.getChildren(), ...this.movers.getChildren()].some(z => Math.abs(pb.bottom - z.body.top) < 5 && pb.right > z.body.left && pb.left < z.body.right);
  }
  // a terrain face right next to Dhruv's body (for wall slide / wall jump)
  wallAt(x) { const pb = this.player.body, s = this.topAt(x); return s !== null && s < pb.bottom - 16; }
  groundY(x) { const t = this.topAt(x); return t === null ? GROUND_Y : t; }
  // Nearest x to the wanted spot that stands on a wide, low-enough piece of ground (no pits / wall tops)
  // Where an enemy can stand: flat-enough, low-enough ground in the run (not on wall tops, not in the arena).
  // While placing the level's enemies, keep them ENEMY_MIN_GAP apart (relaxing only if the level is cramped).
  standX(x) {
    if (!this.spots) {                               // ground continuous for ±56px with no cliff/pit in between
      const h = this.hm.h, res = this.hm.res, k = 56 / res;
      this.spots = [];
      for (let i = Math.ceil(420 / res); i < (LEVEL_LEN - 150) / res; i += 4) {
        let ok = true;
        for (let d = -k; d < k && ok; d++) ok = !isNaN(h[i + d]) && !isNaN(h[i + d + 1]) && Math.abs(h[i + d + 1] - h[i + d]) <= 10;
        if (ok) this.spots.push(i * res);
      }
    }
    const near = gap => this.spots.filter(c => this.usedX.every(u => Math.abs(u - c) >= gap)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    if (!this.placing) return near(0) ?? x;
    for (const gap of [ENEMY_MIN_GAP, ENEMY_MIN_GAP * 0.6, 100, 0]) {
      const c = near(gap);
      if (c !== undefined) { this.usedX.push(c); return c; }
    }
    return x;
  }


  openPause() {
    if (this.paused || this.dead || !this.scene.isActive()) return;
    this.paused = true;
    this.tweens.killTweensOf(this.msg); this.msg.setAlpha(0);
    this.sound.pauseAll();
    this.scene.launch('Pause', { level: this.levelIndex });
    this.scene.pause();
  }

  // ---------------- HUD ----------------
  makeHud() {
    this.hearts = [];
    for (let i = 0; i < PLAYER.hp; i++)
      this.hearts.push(this.add.image(14 + i * 20, 16, 'F3').setOrigin(0).setScrollFactor(0).setDepth(100).setDisplaySize(16, 16));
    this.weaponIcon = this.add.image(VW - 150, 24, 'W0').setScrollFactor(0).setDepth(100).setDisplaySize(28, 28);
    this.weaponText = this.add.text(VW - 130, 14, '', TXT(13)).setScrollFactor(0).setDepth(100);
    this.msg = this.add.text(VW / 2, 70, '', TXT(18, '#ffd27a')).setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.petText = this.add.text(14, 36, '', TXT(11, '#9ff5e0')).setScrollFactor(0).setDepth(100);
    this.updateHud();
  }
  updateHud() {
    this.hearts.forEach((h, i) => h.setAlpha(i < this.hp ? 1 : 0.15));
    const w = WEAPONS[this.weapon];
    this.weaponIcon.setTexture(w.icon).setDisplaySize(28, 28);
    this.weaponText.setText(`${w.name}\n${this.owned.length > 1 ? 'Q/E switch' : ''}`);
    if (this.petText) this.petText.setText([this.pets.includes('cat') ? 'Cat' : '', this.pets.includes('healer') ? `Fairy heals: ${this.healsLeft}` : ''].filter(Boolean).join('  ·  '));
  }
  banner(text, ms = 2000) {
    this.msg.setText(text).setAlpha(1);
    this.tweens.killTweensOf(this.msg);
    this.tweens.add({ targets: this.msg, alpha: 0, delay: ms, duration: 400 });
  }
  say(target, text, ms = 1800, color = '#fff') {
    const t = this.add.text(target.x, target.y - target.displayHeight / 2 - 18, text, TXT(13, color)).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, y: t.y - 20, alpha: 0, delay: ms - 400, duration: 400, onComplete: () => t.destroy() });
    return t;
  }

  // ---------------- Player ----------------
  setPlayerBody() {
    const p = this.player;
    p.setDisplaySize(48, 64);
    const fw = p.frame.realWidth, fh = p.frame.realHeight, top = this.ducking ? 0.45 : 0.08;
    p.body.setSize(fw * 0.5, fh * (1 - top)).setOffset(fw * 0.25, fh * top);
  }

  setWeapon(id) {
    if (!this.owned.includes(id)) return;
    this.weapon = id;
    this.updateHud();
  }

  // ---------------- Companions (always with Dhruv once won) ----------------
  makePets() {
    const p = this.player;
    this.cat = this.fairy = null;
    if (this.pets.includes('cat')) {
      const c = this.cat = this.physics.add.sprite(p.x - 40, p.y, 'W4').setDisplaySize(28, 28).setDepth(6);
      if (this.anims.exists('anim_W4')) c.play('anim_W4');
      c.nextBite = 0; c.setMaxVelocity(400, 900);
      this.physics.add.collider(c, this.solids);
      this.physics.add.collider(c, this.ledges, null, (o, z) => o.body.velocity.y >= 0 && o.body.prev.y + o.body.height <= z.body.top + 4);
      this.physics.add.collider(c, this.movers, null, (o, z) => o.body.velocity.y >= 0 && o.body.prev.y + o.body.height <= z.body.top + 8);
    }
    if (this.pets.includes('healer')) {
      this.fairy = this.add.sprite(p.x, p.y - 50, 'W5').setDisplaySize(32, 37).setDepth(6);
      if (this.anims.exists('anim_W5')) this.fairy.play('anim_W5');
      this.fairy.nextHeal = 0; this.healsLeft = PETS.healer.perLevel;
    }
  }
  updatePets(t) {
    const p = this.player;
    if (this.cat) {
      const c = this.cat, P = PETS.cat, ground = c.body.blocked.down || c.body.touching.down;
      // chewing: sit on the enemy, shake, then it's gone
      if (c.holding) {
        const e = c.holding;
        if (!e.active) { c.holding = null; c.body.setAllowGravity(true); }
        else {
          e.setVelocity(0, 0);
          c.body.reset(e.x + Math.sin(t / 30) * 2, e.y - e.displayHeight * 0.25);
          if (t > c.chewDone) {
            c.holding = null; c.target = null; c.body.setAllowGravity(true); c.restUntil = t + P.restMs;
            this.killEnemy(e); this.say(c, '*burp*', 900, '#ffd27a');
          }
          return this.updateFairy(t);
        }
      }
      // lost (fell, or left far behind): reappear next to Dhruv
      if (c.y > VH + 30 || Math.abs(c.x - p.x) > 450) { c.body.reset(p.x - this.facing * 30, p.y - 10); this.dust(c.x, c.y + 10); }
      const ok = e => e.active && !e.def.invulnerable && !e.hidden && !e.powering && !e.def.fly && !e.heldBy && Math.abs(e.y - p.y) < 90;
      const near = (e, r) => Math.abs(e.x - p.x) - e.displayWidth / 2 < r;
      let target = null;
      const view = this.cameras.main.worldView;
      if (t > (c.restUntil || 0) && c.target && c.target.type === 'monkey' && ok(c.target) && c.target.x > view.left && c.target.x < view.right) {
        target = c.target;                                       // locked on a monkey: chase it anywhere on screen
      } else if (t > (c.restUntil || 0)) {
        const list = this.enemies.getChildren().filter(ok);
        target = list.filter(e => e.type === 'monkey' && near(e, P.monkeyNotice)).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0]   // monkeys first
          || list.filter(e => near(e, P.notice)).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
      } else {                                                   // resting: only nibble bosses that are right there
        target = this.enemies.getChildren().filter(e => ok(e) && e.isBoss !== undefined && near(e, P.notice))[0] || null;
      }
      c.target = target;
      let goal = p.x - this.facing * 36;
      if (target) {
        const gap = Math.abs(target.x - c.x) - target.displayWidth / 2;
        goal = target.x - Math.sign(target.x - c.x || 1) * (target.displayWidth / 2 + 4);
        if (gap <= P.reach) {
          if (target.isBoss === undefined && t > (c.restUntil || 0)) {                 // regular enemy: pounce, hold, chew
            c.holding = target; target.heldBy = c; c.chewDone = t + P.chewMs; c.body.setAllowGravity(false);
            target.setVelocity(0, 0); this.say(target, '*nom nom*', P.chewMs, '#ffb3b3');
            if (this.grabbedBy === target) this.grabbedBy = null;
            return this.updateFairy(t);
          }
          if (t > c.nextBite) { c.nextBite = t + P.cd; this.damageEnemy(target, P.dmg, 0); if (ground) c.setVelocityY(-120); }   // bosses / minis: bite
        }
      }
      const speed = target && target.type === 'monkey' ? P.speed * 1.15 : P.speed;
      const dx = goal - c.x, vx = Math.abs(dx) < 8 ? 0 : Math.sign(dx) * Math.min(speed, Math.abs(dx) * 5);
      c.setVelocityX(vx);
      if (ground && vx) {                                                        // walks; hops steps and gaps
        const dir = Math.sign(vx);
        if ((dir < 0 && c.body.blocked.left) || (dir > 0 && c.body.blocked.right)) c.setVelocityY(-520);
        else if (this.topAt(c.x + dir * 18) === null) c.setVelocityY(-560);
      }
      if (!this.registry.get('placeholders').has('W4') && vx) c.setFlipX(vx > 0);           // art faces left, like every enemy
      if (c.anims.currentAnim) vx || !ground ? c.anims.resume() : c.anims.pause();
    }
    this.updateFairy(t);
  }
  updateFairy(t) {
    const p = this.player;
    if (this.fairy) {
      const f = this.fairy;
      f.setPosition(Phaser.Math.Linear(f.x, p.x - this.facing * 24, 0.2), p.y - 46 + Math.sin(t / 250) * 4);
      f.setAlpha(this.healsLeft > 0 ? 1 : 0.35);
      if (this.hp < PLAYER.hp && this.healsLeft > 0 && t > f.nextHeal) {
        f.nextHeal = t + PETS.healer.cd; this.healsLeft--; this.hp = Math.min(PLAYER.hp, this.hp + PETS.healer.heal);
        this.updateHud(); this.say(p, `+${PETS.healer.heal}`, 600, '#7dff9a');
      }
    }
  }
  cycleWeapon(d) {
    const i = this.owned.indexOf(this.weapon);
    this.setWeapon(this.owned[(i + d + this.owned.length) % this.owned.length]);
  }

  attack() {
    const t = this.gt, w = WEAPONS[this.weapon], p = this.player;
    if (this.dead || this.grabbedBy || t < this.nextAttack || this.ducking) return;
    if (w.kind === 'throw') {
      if (this.hammerOut) return;
      this.nextAttack = t + 200;
      this.pose(-10, 60, 1.04);                                   // wind up, then throw
      this.time.delayedCall(60, () => {
        if (this.dead) return;
        const f = this.facing;
        const h = this.hammerOut = this.physics.add.image(p.x + f * 20, p.y - 10, w.icon).setDisplaySize(26, 26).setDepth(6);
        h.body.setAllowGravity(false); h.setVelocityX(f * 560); h.returnAt = this.gt + 380; h.hit = new Set(); h.nextTrail = 0;
        this.tweens.add({ targets: h, angle: 360 * f, duration: 220, repeat: -1 });
        this.pose(14, 120, 0.96);
        sfx(this, 'S2');
      });
      return;
    }
    this.nextAttack = t + w.cd;
    sfx(this, 'S2');
    const f = this.facing, reach = w.range + 22;
    const hit = (extraKnock = 1, lift = 0) => {
      if (this.dead) return;
      const rect = new Phaser.Geom.Rectangle(f > 0 ? p.x : p.x - reach, p.y - 44, reach, 76);
      let any = false;
      this.enemies.getChildren().slice().forEach(e => {
        if (e.active && Phaser.Geom.Intersects.RectangleToRectangle(rect, e.getBounds())) {
          any = true; this.impact(e.x - f * e.displayWidth * 0.3, Math.min(e.y, p.y - 4), w.anim === 'smash' ? 1.4 : 0.8);
          this.damageEnemy(e, w.dmg, f * (w.knock || 200) * extraKnock);
          if (lift && !e.isBoss && e.body) e.setVelocityY(-lift);
        }
      });
      if (any && w.anim === 'smash') this.cameras.main.shake(90, 0.006);
    };
    ({ jab: () => this.animJab(w, f, reach), combo: () => this.animCombo(w, f, reach, hit),
       whip: () => this.animWhip(w, f, reach), smash: () => this.animSmash(w, f, reach) })[w.anim || 'jab']();
    if (w.anim === 'combo') return;                               // combo calls hit() itself (uppercut knocks up)
    if (w.hitDelay) this.time.delayedCall(w.hitDelay, () => hit()); else hit();
  }

  // ---- attack animations (no attack frames for Dhruv yet: body lean/squash + weapon motion + effects)
  pose(angle, ms, squash = 1, lunge = 0) {
    const p = this.player, sy = p.scaleY;
    this.tweens.killTweensOf(p, ['angle']);
    p.angle = angle * this.facing;
    this.tweens.add({ targets: p, angle: 0, duration: ms, ease: 'Quad.out' });
    if (squash !== 1) this.tweens.add({ targets: p, scaleY: sy * squash, duration: ms / 2, yoyo: true, onComplete: () => p.setScale(p.scaleX, sy) });
    if (lunge && Math.abs(p.body.velocity.x) < 60) p.x += lunge * this.facing;
  }
  impact(x, y, size = 1) {
    const s = this.add.image(x, y, 'fx_star').setDepth(8).setScale(0.4 * size).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: s, scale: 1.1 * size, alpha: 0, angle: 45, duration: 160, onComplete: () => s.destroy() });
  }
  animJab(w, f, reach) {                                          // fists: quick alternating jabs
    const p = this.player, high = (this.jabAlt = !this.jabAlt) ? -14 : -2;
    this.pose(6, 110, 1, 3);
    const fist = this.add.image(p.x + f * 10, p.y + high, w.icon).setDisplaySize(18, 18).setDepth(7).setFlipX(f < 0);
    this.tweens.add({ targets: fist, x: p.x + f * (reach - 6), duration: 70, yoyo: true, ease: 'Quad.out', onComplete: () => fist.destroy() });
    const sl = this.add.image(p.x + f * reach * 0.55, p.y + high, 'fx_jab').setDepth(7).setFlipX(f < 0).setAlpha(0.8);
    this.tweens.add({ targets: sl, alpha: 0, x: sl.x + f * 10, duration: 120, onComplete: () => sl.destroy() });
  }
  animCombo(w, f, reach, hit) {                                   // gloves: jab, jab, UPPERCUT
    const p = this.player;
    this.combo = this.gt - (this.lastCombo || 0) < 500 ? (this.combo || 0) + 1 : 1; this.lastCombo = this.gt;
    if (this.combo >= 3) {
      this.combo = 0;
      this.pose(-12, 160, 1.08);
      const g = this.add.image(p.x + f * 16, p.y + 10, w.icon).setDisplaySize(24, 24).setDepth(7).setFlipX(f < 0);
      this.tweens.add({ targets: g, x: p.x + f * (reach - 10), y: p.y - 34, angle: -40 * f, duration: 110, ease: 'Back.out', onComplete: () => this.tweens.add({ targets: g, alpha: 0, duration: 80, onComplete: () => g.destroy() }) });
      const arc = this.add.image(p.x + f * reach * 0.6, p.y - 16, 'fx_slash').setDisplaySize(44, 60).setAngle(-70 * f).setFlipX(f < 0).setTint(0xff9a8a).setDepth(7);
      this.tweens.add({ targets: arc, alpha: 0, duration: 170, onComplete: () => arc.destroy() });
      hit(1.6, 330);
    } else {
      const high = this.combo === 1 ? -12 : -2;
      this.pose(5, 90, 1, 2);
      const g = this.add.image(p.x + f * 12, p.y + high, w.icon).setDisplaySize(22, 22).setDepth(7).setFlipX(f < 0);
      this.tweens.add({ targets: g, x: p.x + f * (reach - 4), duration: 55, yoyo: true, onComplete: () => g.destroy() });
      const sl = this.add.image(p.x + f * reach * 0.6, p.y + high, 'fx_jab').setDepth(7).setFlipX(f < 0).setTint(0xffb0a0);
      this.tweens.add({ targets: sl, alpha: 0, duration: 100, onComplete: () => sl.destroy() });
      hit();
    }
  }
  animWhip(w, f, reach) {                                         // belt: over the head, then cracks out to full reach
    const p = this.player, g = this.add.graphics().setDepth(7), st = { u: 0 };
    this.pose(-8, 160);
    this.tweens.add({ targets: st, u: 1, duration: 150, ease: 'Quad.in', onUpdate: () => {
      g.clear();
      const hx = p.x + f * 8, hy = p.y - 16, u = st.u;
      const tx = hx + f * reach * u, ty = hy + 12 - 40 * Math.sin(u * Math.PI) * (1 - u * 0.6);
      const cx = hx + f * reach * 0.4 * u - f * 30 * (1 - u), cy = hy - 46 * (1 - u * 0.7);
      const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(hx, hy), new Phaser.Math.Vector2(cx, cy), new Phaser.Math.Vector2(tx, ty));
      g.lineStyle(4, 0x2b1d15, 1); curve.draw(g); g.lineStyle(2, 0x8a5a34, 1); curve.draw(g);
      g.fillStyle(0xd2aa50, 1); g.fillRect(hx - 3, hy - 3, 6, 6);                 // buckle in the hand
    }, onComplete: () => {
      const tx = p.x + f * (reach + 8), ty = p.y - 4;
      this.impact(tx, ty, 0.7);                                  // the crack
      const sl = this.add.image(p.x + f * reach * 0.5, ty, 'fx_slash').setDisplaySize(reach, 26).setFlipX(f < 0).setAlpha(0.5).setTint(0xffd9a0).setDepth(7);
      this.tweens.add({ targets: [sl, g], alpha: 0, duration: 140, onComplete: () => { sl.destroy(); g.destroy(); } });
    } });
  }
  animSmash(w, f, reach) {                                        // sabal: lift behind, slam down in front
    const p = this.player, bar = this.add.image(p.x - f * 10, p.y - 30, w.icon).setDisplaySize(40, 40).setDepth(7).setFlipX(f < 0);
    bar.angle = -60 * f;
    this.pose(-14, 170, 1.05);
    this.tweens.add({ targets: bar, angle: 95 * f, x: p.x + f * (reach - 18), y: p.y + 2, duration: 170, ease: 'Cubic.in', onComplete: () => {
      const gy = this.topAt(p.x + f * (reach - 12)) ?? p.y + 30;
      const arc = this.add.image(p.x + f * reach * 0.45, p.y - 12, 'fx_arc_heavy').setDisplaySize(reach + 30, 84).setFlipX(f < 0).setDepth(7);
      const ring = this.add.image(p.x + f * (reach - 12), gy - 2, 'fx_ring').setDepth(7).setScale(0.3, 0.5);
      this.tweens.add({ targets: ring, scaleX: 1.2, scaleY: 1, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
      this.tweens.add({ targets: [arc, bar], alpha: 0, duration: 160, onComplete: () => { arc.destroy(); bar.destroy(); } });
      this.dust(p.x + f * (reach - 12), gy);
      this.pose(10, 140, 0.9);
    } });
  }

  hurtPlayer(dmg, src) {
    const t = this.gt;
    if (!dmg || this.dead || t < this.invulnUntil || t < this.dashUntil) return;
    this.hp = Math.max(0, this.hp - dmg);
    sfx(this, 'S4');
    this.updateHud();
    this.cameras.main.shake(120, 0.006);
    if (this.hp <= 0) return this.die();
    this.invulnUntil = t + PLAYER.invulnMs; this.knockUntil = t + 220;
    const dir = Math.sign(this.player.x - src.x) || -this.facing;
    this.player.setVelocity(dir * 320, -220);
    this.tweens.add({ targets: this.player, alpha: 0.3, yoyo: true, repeat: 4, duration: 90, onComplete: () => this.player.setAlpha(1) });
  }

  die() {
    this.dead = true; sfx(this, 'S5');
    this.player.setTint(0x884444).setVelocity(0, -200);
    this.player.body.checkCollision.none = true;
    // boss fight: back to the map. In the level: retry from the checkpoint flag if you reached it.
    this.time.delayedCall(1200, () => this.scene.start('GameOver', { level: this.levelIndex, boss: this.arenaOn, checkpoint: !this.arenaOn && this.cpDone }));
  }

  // ---------------- Enemies ----------------
  spawnEnemy(type, x, opts = {}) {
    const d = { ...ENEMIES[type], ...opts };
    if (type === 'warrior' && !opts.sprite) d.sprite = (this.altWoman = !this.altWoman) ? 'M3' : 'M6';   // Tharki's two different women
    if (type === 'cat') {
      d.kind = opts.kind || Phaser.Math.RND.pick(Object.keys(CAT_KINDS));
      if (this.registry.get('loaded').has('M1_' + d.kind)) d.sprite = 'M1_' + d.kind;
    }
    if (!d.fly && !this.arenaOn) x = this.standX(x, this.placing ? 6 : 0);
    const gy = this.groundY(x);
    const e = this.enemies.create(x, d.fly ? gy - 120 : gy - d.h / 2 - 2, d.sprite);
    e.setDisplaySize(d.w, d.h); e.def = d; e.type = type;
    e.hp = e.maxHp = d.hp; e.state = 'idle'; e.until = 0; e.nextAttack = 0; e.stunUntil = 0; e.minions = [];
    e.facing = -1; e.baseX = x;
    if (type === 'cat') {
      e.kind = d.kind; e.nextAttack = this.gt + 600 + Math.random() * 600;
      if (d.sprite === 'M1') { e.setTint(CAT_KINDS[e.kind].tint); e.baseTint = CAT_KINDS[e.kind].tint;
        e.label = this.add.text(x, e.y - 22, CAT_KINDS[e.kind].name, TXT(9, '#ffd27a')).setOrigin(0.5).setDepth(8); }
    }
    if (this.anims.exists('anim_' + d.sprite)) e.play({ key: 'anim_' + d.sprite, startFrame: Math.floor(Math.random() * 2) });
    if (d.fly) e.body.setAllowGravity(false);
    if (d.ai === 'aunty') {                       // hides underground until Dhruv comes close
      e.body.setImmovable(true); e.body.setAllowGravity(false);
      e.top = gy; e.hidden = true; e.y = gy + d.h / 2 + 6; e.body.enable = false; e.setDepth(1);
      e.crack = this.add.image(x, gy + 1, 'prop_crack').setOrigin(0.5, 1).setDepth(3);
    }
    return e;
  }

  spawnBoss(x, isBoss) {
    const B = this.B, s = isBoss ? B.boss : B.mini;
    const big = isBoss ? 1 : 0.62;
    const e = this.spawnEnemy('warrior', x, {
      name: B.name, sprite: B.sprite, standable: B.standable, catBreakMs: B.catBreakMs, w: 96 * big, h: 128 * big, ai: B.ai, speed: B.speed, range: B.range,
      windup: B.windup, cd: B.cd, minion: B.minion, maxMinions: B.maxMinions, dmg: s.dmg, hp: s.hp, contact: 1,
    });
    e.isBoss = isBoss; e.phase = 1;
    if (!this.registry.get('placeholders').has(B.sprite)) {         // real art: hitbox hugs the figure, not the empty frame
      const img = this.textures.get(B.sprite).getSourceImage(), fw = e.frame.realWidth, fh = e.frame.realHeight;
      const c = document.createElement('canvas'); c.width = fw; c.height = fh; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, fw, fh).data; let l = fw, r = 0;
      for (let yy = 0; yy < fh; yy += 2) for (let xx = 0; xx < fw; xx++) if (d[(yy * fw + xx) * 4 + 3] > 100) { if (xx < l) l = xx; if (xx > r) r = xx; }
      if (r > l) e.body.setSize(Math.max(20, r - l + 1), fh * 0.96).setOffset(l, fh * 0.04);
    }
    e.label = this.add.text(x, e.y - e.displayHeight / 2 - 12, B.name, TXT(11, isBoss ? '#ff6b6b' : '#ffb3b3')).setOrigin(0.5).setDepth(8);
    return e;
  }

  damageEnemy(e, dmg, knock) {
    if (!e.active) return;
    if (e.def.invulnerable || e.powering) { this.say(e, 'clink', 400, '#aaa'); return; }
    e.hp -= dmg; sfx(this, 'S3');
    e.setTintFill(0xffffff);
    this.time.delayedCall(70, () => { if (e.active) { e.clearTint(); if (e.phase === 2) e.setTint(0xff9999); if (e.baseTint) e.setTint(e.baseTint); } });
    if (!e.isBoss && knock && e.type !== 'monkey') { e.setVelocityX(knock); e.stunUntil = this.gt + 180; }
    if (e.isBoss) this.updateBossBar();
    if (e.riding) this.mountAnim(e, 'hurt', true, 220);
    if (e.hp <= 0) return this.killEnemy(e);
  }

  killEnemy(e) {
    if (e.timer) e.timer.destroy();
    if (e.crack) e.crack.destroy();
    if (e.carrying) { if (e.icon) e.icon.destroy(); this.owned.push(e.carrying); this.owned.sort((a, b) => WEAPON_ORDER.indexOf(a) - WEAPON_ORDER.indexOf(b)); this.banner(`Got your ${WEAPONS[e.carrying].name} back!`); this.updateHud(); }
    if (e.label) e.label.destroy();
    [e.sabal, e.sabalPending].forEach(sb => sb && sb.active && this.tweens.add({ targets: sb, alpha: 0, y: sb.y + 30, duration: 500, onComplete: () => sb.destroy() }));
    if (e.mount && e.riding) {                                     // the cat flops over, then fades
      const m = e.mount; m.busyUntil = Infinity; e.riding = false;
      if (this.anims.exists('anim_M2_defeat')) m.play('anim_M2_defeat'); else m.setTexture('M2_defeat');
      this.tweens.add({ targets: m, alpha: 0, delay: 1800, duration: 600, onComplete: () => m.destroy() });
    } else if (e.mount) e.mount.destroy();
    e.minions.forEach(m => m.active && this.killEnemy(m));
    const ghost = this.add.image(e.x, e.y, e.texture.key).setDisplaySize(e.displayWidth, e.displayHeight).setTint(0x000000);
    this.tweens.add({ targets: ghost, alpha: 0, y: e.y - 20, duration: 400, onComplete: () => ghost.destroy() });
    e.destroy();
    if (e.isBoss) this.bossDefeated();
  }

  touchEnemy(e) {
    if (!e.active || this.dead || e.heldBy) return;
    if (e.def.standable && (this.standingOn === e || this.player.body.bottom <= e.body.top + 16)) return;   // on its head: no touch damage
    const ai = e.def.ai;
    if (ai === 'bobba') return this.bobbaTouch();
    if (ai === 'gayansh') return this.grab(e);
    if (ai === 'monkey' && !e.carrying) {
      this.hurtPlayer(e.def.contact, e);
      if (this.weapon !== 'fists' && !e.carrying) {
        const w = this.weapon;
        e.carrying = w; this.owned = this.owned.filter(x => x !== w);
        this.setWeapon('fists');
        e.icon = this.add.image(e.x, e.y - 26, WEAPONS[w].icon).setDisplaySize(18, 18).setDepth(8);
        e.escapeAt = this.gt + RULES.monkeyStealMs; e.runDir = undefined;
        e.timer = this.add.text(e.x, e.y - 44, String(RULES.monkeyStealMs / 1000), TXT(12, '#ff6b6b')).setOrigin(0.5).setDepth(8);
        this.banner(`Monkey stole your ${WEAPONS[w].name}! Kill it!`);
      }
      return;
    }
    if (e.def.contact) this.hurtPlayer(e.def.contact, e);
  }

  bobbaTouch() {
    if (this.bobbaUsed) return;
    this.bobbaUsed = true;
    this.banner(TEXT.bobba);
    this.cameras.main.flash(300, 255, 255, 255);
    this.teleportTo = 80; this.safeX = 80; this.grabbedBy = null;   // applied in update(): moving the body inside a physics callback gets undone
    this.enemies.getChildren().filter(e => e.def.ai === 'bobba').forEach(e => e.destroy());
  }

  grab(e) {
    if (this.grabbedBy || this.gt < e.stunUntil || this.gt < this.invulnUntil) return;
    this.grabbedBy = e; this.mash = 0; this.nextHugDmg = this.gt + 600;
    this.say(e, TEXT.hug, 1200, '#ff8ac6');
    this.banner('Mash J / ← → to break free!', 1200);
  }

  // Boss power-up (plays at the start of the boss fight)
  powerUp(e) {
    const B = this.B;
    e.powering = true; e.setVelocity(0, 0); sfx(this, 'S6');
    const prop = this.add.image(e.x, e.y - e.displayHeight / 2 - 30, B.prop).setDisplaySize(40, 40).setDepth(9).setVisible(!B.powerFx);
    this.tweens.add({ targets: prop, y: prop.y - 10, yoyo: true, repeat: 5, duration: 180 });
    if (B.powerFx === 'sabalDrop') this.sabalDrop(e);
    this.say(e, B.powerText, 2200, '#ffd27a');
    this.banner(`${B.name} is powering up!`, 1800);
    const fancyMount = B.phase2.onPhase2 === 'mount' && this.registry.get('loaded').has('M2_idle');
    if (fancyMount) {                                              // the small cat drinks the can and grows, next to Meow
      const mx = e.x + 110, my = this.groundY(mx) + 2;
      e.mount = this.add.sprite(mx, my, 'M2_grow', 0).setOrigin(0.5, 1).setDepth(4);
      e.mount.setDisplaySize(161 * MOUNT.scale, 122 * MOUNT.scale); e.mount.fancy = true;
      if (this.anims.exists('anim_M2_grow')) e.mount.play('anim_M2_grow');
      this.time.addEvent({ delay: 70, repeat: 28, callback: () => this.sparkle(e.mount, 2) });
    }
    this.time.delayedCall(B.powerMs || 2200, () => {
      prop.destroy();
      if (!e.active) return;
      this.cameras.main.shake(300, 0.01);
      e.powering = false; e.phase = 2;
      Object.assign(e.def, B.phase2);
      e.setDisplaySize(e.displayWidth * 1.15, e.displayHeight * 1.15).setTint(0xff9999);
      e.body.reset(e.x, this.groundY(e.x) - e.displayHeight / 2 - 2); // grow upward, not into the floor
      e.nextSpecial = this.gt + 1500;
      if (B.phase2.onPhase2 === 'mount') {
        if (fancyMount) this.rideMount(e);
        else {
          e.mount = this.add.sprite(e.x, this.groundY(e.x) - 40, 'M2').setDisplaySize(128, 80).setDepth(4);
          if (this.anims.exists('anim_M2')) e.mount.play('anim_M2');
        }
        this.swarm(e, 4);
      }
      if (B.phase2.onPhase2 === 'squad') this.squad(e);
    });
  }

  // ---- BLDC's big sabal (W3 art: grip bottom-left, tip top-right; origin on the grip so it swings from the hand)
  // point(theta): bar points at screen angle theta (deg, 0 = right, 90 = down, -90 = up)
  sabalSprite(x, y) { const s = this.add.image(x, y, 'W3').setOrigin(0.16, 0.87).setDisplaySize(120, 120).setDepth(6); s.point = th => s.setAngle(th + 45); return s; }
  sabalDrop(e) {
    const dir = Math.sign((LEVEL_LEN + ARENA_W / 2) - e.x) || -1, sx = e.x + dir * 130, gy = this.groundY(sx);
    const sb = this.sabalSprite(sx, -140); sb.point(90);                         // point first, falling
    const glint = this.add.image(sx, gy - 60, 'fx_glow').setTint(0xa8d8ff).setScale(0.5).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(5);
    this.tweens.add({ targets: glint, alpha: 0.8, scale: 3, duration: 450 });   // light where it will land
    this.tweens.add({ targets: sb, y: gy - 105, duration: 480, ease: 'Quad.in', delay: 250, onComplete: () => {
      glint.destroy();
      this.cameras.main.shake(260, 0.012); this.cameras.main.flash(120, 200, 230, 255); sfx(this, 'S6');
      this.dust(sx, gy); this.dust(sx + 10, gy);
      const ring = this.add.image(sx, gy - 2, 'fx_ring').setTint(0xcfe8ff).setDepth(6).setScale(0.3, 0.5);
      this.tweens.add({ targets: ring, scaleX: 1.6, scaleY: 1.1, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
      // BLDC walks over and pulls it out
      const to = sx - dir * 34;
      this.tweens.add({ targets: e, x: to, duration: 750, delay: 300, onUpdate: () => e.body && e.body.reset(e.x, e.y), onComplete: () => {
        if (!e.active) { sb.destroy(); return; }
        this.say(e, '*yank*', 500, '#cfe8ff'); this.dust(sx, gy);
        this.tweens.add({ targets: sb, x: e.x + dir * 14, y: e.y - 14, angle: -90 + 45, duration: 260, ease: 'Back.out', onComplete: () => {
          this.tweens.add({ targets: sb, y: sb.y - 18, duration: 300, yoyo: true });          // raise it overhead
          const g = this.add.image(e.x, e.y - 60, 'fx_glow').setTint(0xa8d8ff).setScale(1).setAlpha(0.9).setBlendMode(Phaser.BlendModes.ADD).setDepth(7);
          this.tweens.add({ targets: g, scale: 7, alpha: 0, duration: 500, onComplete: () => g.destroy() });
          e.sabal = sb;
        } });
      } });
    } });
    e.sabalPending = sb;
  }
  // held on the shoulder; raised higher while winding up; swung down in front on the strike
  updateSabal(e) {
    const sb = e.sabal; if (!sb || sb.swinging) return;
    sb.setVisible(this.registry.get('placeholders').has(e.texture.key) || e.state === 'windup');   // real art already holds it
    const p = this.player, dir = e.state === 'windup' ? e.facing : (Math.sign(p.x - e.x) || e.facing || -1);
    sb.setPosition(e.x + dir * 16, e.y - e.displayHeight * 0.12);
    sb.point(dir < 0 ? (e.state === 'windup' ? -35 : -65) : (e.state === 'windup' ? -145 : -115));   // bar up and back over the shoulder
  }
  sabalSwing(e, reach) {
    const sb = e.sabal, f = e.facing; sb.swinging = true; sb.setVisible(true);
    const from = f < 0 ? -35 : -145, to = f < 0 ? -200 : 20, st = { th: from };
    this.tweens.add({ targets: st, th: to, duration: 150, ease: 'Cubic.in', onUpdate: () => sb.point(st.th), onComplete: () => {
      const ix = e.x + f * Math.min(reach, 105), gy = this.groundY(ix);
      this.cameras.main.shake(140, 0.009); this.dust(ix, gy); this.impact(ix, gy - 10, 1.4);
      const ring = this.add.image(ix, gy - 2, 'fx_ring').setTint(0xcfe8ff).setDepth(6).setScale(0.3, 0.5);
      this.tweens.add({ targets: ring, scaleX: 1.3, scaleY: 1, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
      this.time.delayedCall(260, () => { sb.swinging = false; });
    } });
  }

  // Meow climbs onto the grown cat: his sprite sits on the saddle, his body still stands on the ground
  sparkle(target, n, burst) {                                   // gold sparkles around a sprite
    if (!target || !target.active) return;
    const b = target.getBounds();
    for (let i = 0; i < n; i++) {
      const x = Phaser.Math.Between(b.left + 10, b.right - 10), y = Phaser.Math.Between(b.top + 10, b.bottom - 15);
      const s = this.add.image(burst ? b.centerX : x, burst ? b.centerY : y, 'fx_star').setTint(Phaser.Math.RND.pick([0xffe08a, 0xfff6d8, 0xffc070]))
        .setScale(0.35 + Math.random() * 0.4).setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
      this.tweens.add({ targets: s, x: burst ? x + (x - b.centerX) * 0.6 : x, y: (burst ? y : y - 22), angle: 90, scale: 0.05, alpha: 0,
        duration: 450 + Math.random() * 300, onComplete: () => s.destroy() });
    }
  }
  rideMount(e) {
    const g = this.add.image(e.mount.x, e.mount.y - 60, 'fx_glow').setTint(0xffe08a).setScale(2).setAlpha(0.9).setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
    this.tweens.add({ targets: g, scale: 9, alpha: 0, duration: 450, onComplete: () => g.destroy() });   // flash at full size
    this.sparkle(e.mount, 16, true);
    const sc = MOUNT.scale, seat = MOUNT.seatY * sc, fw = e.frame.realWidth, fh = e.frame.realHeight;
    e.riding = true; e.mDir = -1; e.setDepth(4.5);
    e.body.setSize(fw * 0.7, fh).setOffset(fw * 0.15, seat / e.scaleY);
    e.body.reset(e.x, this.groundY(e.x) - e.displayHeight / 2 - seat - 2);
    this.dust(e.x, this.groundY(e.x)); this.cameras.main.shake(200, 0.008);
    this.mountAnim(e, 'idle', true);
  }
  mountAnim(e, key, force, busyMs = 0) {
    const m = e.mount; if (!m || !e.riding) return;
    if (!force && this.gt < (m.busyUntil || 0)) return;
    if (busyMs) m.busyUntil = this.gt + busyMs;
    const anim = 'anim_M2_' + key;
    if (this.anims.exists(anim)) { if (force || !m.anims.currentAnim || m.anims.currentAnim.key !== anim) m.play(anim); }
    else { m.anims.stop(); if (m.texture.key !== 'M2_' + key) m.setTexture('M2_' + key); }
  }
  // all cats dead -> a short break before new ones (Meow)
  catBreak(e, t) {
    if (!e.def.catBreakMs) return false;
    const cats = e.minions.filter(m => m.active && m.type === 'cat').length;
    if (cats > 0) { e.hadCats = true; e.breakUntil = 0; return false; }
    if (e.hadCats && !e.breakUntil) e.breakUntil = t + e.def.catBreakMs;
    return t < (e.breakUntil || 0);
  }
  swarm(e, n) {
    e.minions = e.minions.filter(m => m.active);
    if (this.catBreak(e, this.gt)) return;
    if (e.riding) this.mountAnim(e, 'roar', true, 700);
    n = Math.min(n, (e.def.maxMinions || 6) - e.minions.length);
    const out = e.minions.filter(m => m.type === 'cat').map(m => m.kind);
    const kinds = Phaser.Utils.Array.Shuffle(Object.keys(CAT_KINDS).filter(k => !out.includes(k))).concat(Phaser.Utils.Array.Shuffle(Object.keys(CAT_KINDS)));
    for (let i = 0; i < n; i++) {
      const c = this.spawnEnemy('cat', Phaser.Math.Clamp(e.x + (i % 2 ? 1 : -1) * (40 + i * 30), this.arenaLeft() + 20, this.arenaRight() - 20), { kind: kinds[i] });
      e.minions.push(c);
    }
  }
  squad(e) {
    const L = this.arenaLeft(), R = this.arenaRight();
    e.minions.push(this.spawnEnemy('warrior', L + 40), this.spawnEnemy('warrior', R - 40));
    if (!e.minions.some(m => m.active && m.type === 'fairy')) {
      const f = this.spawnEnemy('fairy', e.x); f.owner = e; f.nextHeal = this.gt + 2000; e.minions.push(f);
    }
  }
  arenaLeft() { return this.arenaOn ? LEVEL_LEN : 0; }
  arenaRight() { return this.arenaOn ? LEVEL_LEN + ARENA_W : LEVEL_LEN; }

  shockwaves(x, dmg) {
    [-1, 1].forEach(d => {
      const w = this.enemyShots.create(x, this.groundY(x) - 12, 'fx_wave');
      w.dmg = dmg; w.wave = true; w.setVelocityX(d * 330);
      this.time.delayedCall(2200, () => w.active && w.destroy());
    });
    this.cameras.main.shake(150, 0.008);
  }

  throwHammer(e) {
    const p = this.player, T = 0.9, g = this.physics.world.gravity.y;
    const h = this.physics.add.image(e.x, e.y - 20, 'M5').setDisplaySize(24, 24).setDepth(6);
    this.enemyShots.add(h); h.body.setAllowGravity(true);
    h.dmg = e.def.dmg;
    h.setVelocity((p.x - e.x) / T, (p.y - (e.y - 20)) / T - 0.5 * g * T);
    h.setAngularVelocity(600);
    this.time.delayedCall(2500, () => h.active && h.destroy());
  }

  lightning(e) {
    const x = this.player.x;
    const warn = this.add.rectangle(x, VH / 2, 44, VH, 0xff3030, 0.25).setDepth(3);
    this.time.delayedCall(e.def.warnMs || 700, () => {
      warn.destroy();
      if (!e.active) return;
      const bolt = this.add.rectangle(x, VH / 2, 34, VH, 0xcfe8ff, 0.95).setDepth(20);
      this.tweens.add({ targets: bolt, alpha: 0, duration: 250, onComplete: () => bolt.destroy() });
      this.cameras.main.shake(100, 0.006);
      if (Math.abs(this.player.x - x) < 32) this.hurtPlayer(e.def.dmg, { x });
    });
  }

  updateEnemy(e, t) {
    const p = this.player, d = e.def, dx = p.x - e.x, dist = Math.abs(dx);
    if (e.label) e.label.setPosition(e.x, e.y - e.displayHeight / 2 - 12);
    if (e.sabal) this.updateSabal(e);
    if (e.mount && e.riding) {                                     // the cat walks under Meow, saddle under him
      const m = e.mount, vx = e.body.velocity.x;
      e.mDir = Math.abs(vx) > 5 ? Math.sign(vx) : Math.sign(p.x - e.x) || e.mDir;   // standing: face Dhruv
      m.setFlipX(e.mDir > 0);
      m.setPosition(e.x - MOUNT.seatX * MOUNT.scale * (e.mDir > 0 ? -1 : 1), e.body.bottom + 2);
      this.mountAnim(e, Math.abs(vx) > 130 ? 'run' : Math.abs(vx) > 20 ? 'walk' : 'idle');
    } else if (e.mount && !e.mount.fancy) e.mount.setPosition(e.x, e.y + e.displayHeight / 2 - 40).setFlipX(e.flipX);
    if (e.icon) e.icon.setPosition(e.x, e.y - 26);
    if (e.heldBy) { e.setVelocityX(0); return; }                // being chewed by the pet cat
    if (e.powering || t < e.stunUntil) return;
    if (e.type === 'monkey') {                       // the monkey never falls: remember safe ground, rescue if needed
      if (e.body.blocked.down && this.topAt(e.x - 24) !== null && this.topAt(e.x + 24) !== null) e.safeX = e.x;
      if (e.body.blocked.down) e.safeY = e.y;
      const overPit = this.topAt(e.x) === null;
      if (e.y > VH || (overPit && e.body.velocity.y > 0 && e.y > (e.safeY || e.y) + 24)) {   // dropping into a pit: back to safe ground
        const sx = e.safeX || e.baseX; e.body.reset(sx, this.groundY(sx) - 20); e.runDir = -(e.runDir || 1);
      }
    }
    if (e.y > VH + 50) return this.killEnemy(e); // fell in a pit

    // Boss specials
    if (e.isBoss && e.phase === 2 && d.special && t > e.nextSpecial && e.state !== 'leap') {
      e.nextSpecial = t + d.specialCd;
      if (d.special === 'slam' && e.body.blocked.down) {
        e.state = 'leap'; e.wasAir = false;
        e.setVelocity(Phaser.Math.Clamp(dx, -400, 400), -560);
        return;
      }
      if (d.special === 'lightning') this.lightning(e);
      if (d.special === 'swarm') this.swarm(e, 4);
      if (d.special === 'squad' && !e.minions.some(m => m.active && m.type === 'warrior')) this.squad(e);
    }
    if (e.state === 'leap') {
      if (!e.body.blocked.down) e.wasAir = true;
      else if (e.wasAir) { e.setVelocityX(0); this.shockwaves(e.x, d.dmg); e.state = 'recover'; e.until = t + 600; }
      return;
    }

    switch (d.ai) {
      case 'melee': {
        if (e.state === 'windup') {
          if (t > e.until) {
            if (dist <= d.range + 20 && Math.sign(dx) === e.facing && Math.abs(p.y - e.y) < 80) this.hurtPlayer(d.dmg, e);
            if (e.sabal) this.sabalSwing(e, d.range);
            else {
              const fx = this.add.image(e.x + e.facing * d.range / 2, e.y, 'fx_slash').setTint(0xff6060).setFlipX(e.facing < 0)
                .setDisplaySize(Math.max(40, d.range), 70).setDepth(7);
              this.tweens.add({ targets: fx, alpha: 0, duration: 160, onComplete: () => fx.destroy() });
            }
            e.clearTint(); if (e.phase === 2) e.setTint(0xff9999);
            e.state = 'recover'; e.until = t + 450;
          }
          return;
        }
        if (e.state === 'recover') { e.setVelocityX(0); if (t > e.until) e.state = 'idle'; return; }
        if (dist < d.range && t > e.nextAttack) {
          e.state = 'windup'; e.facing = Math.sign(dx) || 1; e.until = t + d.windup; e.nextAttack = t + d.cd;
          e.setVelocityX(0); e.setTint(0xffaa44);
          return;
        }
        e.setVelocityX(dist < (e.isBoss ? 900 : 450) ? Math.sign(dx) * d.speed : 0);
        break;
      }
      case 'summon': {
        e.minions = e.minions.filter(m => m.active);
        const onBreak = this.catBreak(e, t);
        if (dist < 200) e.setVelocityX(-Math.sign(dx) * d.speed);
        else if (dist > 330 && dist < 600) e.setVelocityX(Math.sign(dx) * d.speed * (e.riding ? MOUNT.walkSpeed : 1));   // riding: waddles in
        else e.setVelocityX(0);
        if (e.x < this.arenaLeft() + 40 || e.x > this.arenaRight() - 40) e.setVelocityX(Math.sign(dx) * d.speed);
        if (dist < 600 && t > e.nextAttack && !onBreak && e.minions.length < (d.maxMinions || 2)) {
          e.nextAttack = t + d.cd;
          const out = e.minions.filter(m => m.type === 'cat').map(m => m.kind), free = Object.keys(CAT_KINDS).filter(k => !out.includes(k));
          e.minions.push(this.spawnEnemy(d.minion, e.x + Math.sign(dx) * 40, d.minion === 'cat' && free.length ? { kind: Phaser.Math.RND.pick(free) } : {}));
        }
        break;
      }
      case 'throw': {
        if (dist < 240) e.setVelocityX(-Math.sign(dx) * d.speed); else if (dist > 360 && dist < 650) e.setVelocityX(Math.sign(dx) * d.speed); else e.setVelocityX(0);
        if (e.x < this.arenaLeft() + 40 || e.x > this.arenaRight() - 40) e.setVelocityX(Math.sign(dx) * d.speed);
        if (dist < 600 && t > e.nextAttack) { e.nextAttack = t + d.cd; this.throwHammer(e); }
        break;
      }
      case 'chaser': e.setVelocityX(Math.sign(dx) * d.speed); break;
      case 'cat': this.updateCat(e, t, dx, dist); break;
      case 'fairy': {
        const o = e.owner;
        if (!o || !o.active) { e.setVelocity(0, 0); break; }
        e.x = o.x + Math.sin(t / 500) * 50; e.y = o.y - o.displayHeight / 2 - 40 + Math.sin(t / 300) * 10;
        if (t > e.nextHeal && o.hp < o.maxHp) {
          e.nextHeal = t + 2000; o.hp = Math.min(o.maxHp, o.hp + 1); this.updateBossBar(); this.say(o, '+1', 600, '#7dff9a');
        }
        break;
      }
      case 'bobba':
        if (t > e.until) { e.until = t + 2000; e.facing *= -1; }
        e.setVelocityX(e.facing * d.speed);
        break;
      case 'monkey':
        if (this.cat && this.cat.target === e) {                // the pet cat is after it: run from the cat
          if (!e.scared) { e.scared = true; this.say(e, '!!', 700, '#ffd27a'); }
          const away = Math.sign(e.x - this.cat.x) || 1, v = this.cameras.main.worldView;
          const blocked = this.topAt(e.x + away * 30) === null || e.x + away * 40 > v.right || e.x + away * 40 < v.left;
          e.setVelocityX(blocked ? -away * 60 : away * 200);
          if (e.body.blocked.down && t > (e.nextHop || 0) && this.clearPath(e.x, away, 160)) { e.nextHop = t + 600; e.setVelocityY(-400); }
          if (e.timer && e.carrying) e.timer.setText(Math.ceil((e.escapeAt - t) / 1000)).setPosition(e.x, e.y - 44);
          break;
        }
        e.scared = false;
        if (e.carrying) {
          // flees but never leaves the screen: turns at the screen edge and jumps over Dhruv
          const v = this.cameras.main.worldView, ground = e.body.blocked.down;
          if (e.runDir === undefined) e.runDir = Math.sign(e.x - p.x) || 1;
          if (ground && ((e.runDir > 0 && e.x > v.right - 110) || (e.runDir < 0 && e.x < v.left + 110))) {
            e.runDir *= -1; if (ground && this.clearPath(e.x, e.runDir, 280)) e.setVelocityY(-620);   // leap back over Dhruv
          } else if (ground && t > (e.nextHop || 0)) { e.nextHop = t + 700 + Math.random() * 800; if (this.clearPath(e.x, e.runDir, 180)) e.setVelocityY(-380); }
          e.setVelocityX(e.runDir * 230);
          if (e.x < v.left - 40 || e.x > v.right + 40) {                         // camera jumped (send-back, respawn): come back into view
            const side = e.x < v.left ? 1 : -1;
            for (let x = side > 0 ? v.left + 40 : v.right - 40; x > v.left && x < v.right; x += side * 16)
              if (this.topAt(x) !== null && this.topAt(x + 16) !== null) { e.body.reset(x, this.topAt(x) - 20); e.runDir = side; this.dust(x, this.topAt(x)); break; }
          }
          const cx = Phaser.Math.Clamp(e.x, v.left + 16, v.right - 16);          // keep on screen, but never over a pit
          if (cx !== e.x && this.topAt(cx) !== null) { e.x = cx; if (!ground) e.setVelocityX(0); }
          const left = Math.ceil((e.escapeAt - t) / 1000);
          if (e.timer) e.timer.setText(left).setPosition(e.x, e.y - 44);
          if (t > e.escapeAt) {
            const w = e.carrying; e.carrying = null;
            if (!testMode()) { this.save.weapons = this.save.weapons.filter(x => x !== w); writeSave(this.save); }
            this.banner(`The monkey escaped with your ${WEAPONS[w].name}! Beat that boss again to get it back.`, 3000);
            e.body.enable = false; e.timer.destroy();
            this.tweens.add({ targets: [e, e.icon], y: '-=420', duration: 700, ease: 'Quad.in', onComplete: () => { if (e.icon) e.icon.destroy(); if (e.active) e.destroy(); } });
          }
        } else if (dist < 400) e.setVelocityX(Math.sign(dx) * d.speed); else e.setVelocityX(0);
        break;
      case 'gayansh':
        if (this.grabbedBy === e) { e.setVelocityX(0); break; }
        if (t > e.stunUntil && dist < 280) { this.pullX = Math.sign(e.x - p.x) * 130; e.setVelocityX(Math.sign(dx) * d.speed); }
        else e.setVelocityX(0);
        break;
      case 'aunty':
        if (e.moving) break;
        if (e.hidden && dist < 190 && t > (e.nextRise || 0)) {                 // burst out of the ground
          e.moving = true; e.crack.setVisible(false);
          this.cameras.main.shake(140, 0.005); this.dust(e.x, e.top);
          this.tweens.add({ targets: e, y: e.top - d.h / 2, duration: 380, ease: 'Back.out', onComplete: () => {
            if (!e.active) return;
            e.moving = false; e.hidden = false; e.setDepth(4); e.body.enable = true; e.body.reset(e.x, e.y);
            e.nextLine = t + 4000; this.say(e, e.line, 2000, '#9ff5e0');
          } });
        } else if (!e.hidden && dist > 420) {                                  // sink back down
          e.moving = true; e.body.enable = false; e.setDepth(1); this.dust(e.x, e.top);
          this.tweens.add({ targets: e, y: e.top + d.h / 2 + 6, duration: 500, onComplete: () => { if (!e.active) return; e.moving = false; e.hidden = true; e.crack.setVisible(true); e.nextRise = this.gt + 1200; } });
        } else if (!e.hidden && dist < 180 && t > e.nextLine) { e.nextLine = t + 4000; this.say(e, e.line, 2000, '#9ff5e0'); }
        break;
    }
    if (!d.fly && d.ai !== 'aunty' && e.body.blocked.down && e.state !== 'leap') {
      const vx = e.body.velocity.x;
      if (vx && ((vx < 0 && e.body.blocked.left) || (vx > 0 && e.body.blocked.right))) e.setVelocityY(-430);   // hop a step
      else if (vx && this.topAt(e.x + Math.sign(vx) * (e.displayWidth / 2 + 4)) === null) {                    // pit ahead
        if (d.ai === 'monkey' && e.carrying) { e.runDir = -Math.sign(vx); e.setVelocity(e.runDir * 230, -300); } // monkey turns back at pits
        else { e.setVelocityX(0); if (d.ai === 'bobba') { e.facing *= -1; e.until = t + 2000; } }
      }
    }
    if ((d.ai === 'monkey' || e.type === 'warrior' && !e.isBoss) && e.anims.currentAnim)       // walk cycles only while moving
      Math.abs(e.body.velocity.x) > 5 || !e.body.blocked.down ? e.anims.resume() : e.anims.pause();
    if (d.ai === 'aunty' && !this.registry.get('placeholders').has(e.texture.key)) e.setFlipX(p.x > e.x);   // she faces Dhruv
    if (d.ai !== 'aunty' && d.ai !== 'fairy' && !this.registry.get('placeholders').has(e.texture.key)) e.setFlipX(e.body.velocity.x > 0 || (e.state !== 'idle' && e.facing > 0));
  }

  // ---------------- Boss arena ----------------
  startBoss() {
    if (this.arenaOn) return;                                    // never two bosses
    this.arenaOn = true;
    this.cameras.main.stopFollow();
    this.cameras.main.pan(LEVEL_LEN + ARENA_W / 2, VH / 2, 600);
    this.time.delayedCall(650, () => this.cameras.main.setBounds(LEVEL_LEN, 0, ARENA_W, VH));
    this.physics.world.setBounds(LEVEL_LEN, 0, ARENA_W, VH, true, true, false, false);
    this.enemies.getChildren().slice().forEach(e => { if (e.x < LEVEL_LEN) { if (e.label) e.label.destroy(); if (e.icon) e.icon.destroy(); e.destroy(); } });
    music(this, 'S8');
    this.hp = PLAYER.hp; this.updateHud();                       // every boss fight starts on full hearts
    this.boss = this.spawnBoss(LEVEL_LEN + ARENA_W - 160, true);
    this.boss.powering = true;
    this.banner(this.B.name, 1400);
    this.time.delayedCall(900, () => { if (this.boss.active) this.powerUp(this.boss); });   // fight opens with the power-up
    this.bossBarBg = this.add.rectangle(VW / 2, VH - 24, 504, 18, 0x000000, 0.8).setScrollFactor(0).setDepth(100);
    this.bossBar = this.add.rectangle(VW / 2 - 250, VH - 24, 500, 12, 0xc0392b).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);
    this.bossName = this.add.text(VW / 2, VH - 46, this.B.name, TXT(14, '#ff6b6b')).setOrigin(0.5).setScrollFactor(0).setDepth(101);
  }
  updateBossBar() { if (this.bossBar && this.boss) this.bossBar.width = 500 * Math.max(0, this.boss.hp) / this.boss.maxHp; }

  bossDefeated() {
    sfx(this, 'S9');
    this.enemies.getChildren().slice().forEach(e => e.destroy());
    this.enemyShots.clear(true, true);
    const reward = this.L.reward, w = itemInfo(reward), pet = !!PETS[reward];
    this.time.delayedCall(800, () => {
      sfx(this, 'S10');
      if (!testMode()) {
        if (!this.save.cleared.includes(this.levelIndex)) this.save.cleared.push(this.levelIndex);
        if (!this.save.weapons.includes(reward)) this.save.weapons.push(reward);
      }
      writeSave(this.save);
      const cx = VW / 2, cy = VH / 2;
      this.add.rectangle(cx, cy, VW, 160, 0x000000, 0.7).setScrollFactor(0).setDepth(110);
      const ic = this.add.image(cx, cy - 25, w.icon).setScrollFactor(0).setDepth(111);
      ic.setScale(56 / Math.max(ic.width, ic.height));                 // fit, keep shape
      this.tweens.add({ targets: ic, angle: 360, duration: 800 });
      this.add.text(cx, cy + 30, `${this.B.name} defeated!\n${pet ? `The ${w.name} joins Dhruv for good!` : `Dhruv got the ${w.name}!`}`, TXT(20, '#ffd27a')).setOrigin(0.5).setAlign('center').setScrollFactor(0).setDepth(111);
      this.time.delayedCall(3000, () => this.scene.start('Map'));
    });
  }

  // ---------------- Main loop ----------------
  update(_time, dt) {
    if (this.dead || this.paused) return;
    this.gt += Math.min(dt, 50);                    // own clock: stops while paused
    const t = this.gt, p = this.player, c = this.ctl;
    this.updateMovers();
    if (this.teleportTo !== undefined) { p.body.reset(this.teleportTo, this.groundY(this.teleportTo) - 60); this.teleportTo = undefined; }
    c.poll();
    if (c.pressed('pause')) return this.openPause();
    const cam = this.cameras.main;
    this.pxMid.tilePositionX = cam.scrollX * 0.15; this.pxNear.tilePositionX = cam.scrollX * 0.4;

    // weapon switching
    if (c.pressed('prevWeapon')) this.cycleWeapon(-1);
    if (c.pressed('nextWeapon')) this.cycleWeapon(1);
    for (let i = 0; i < WEAPON_ORDER.length; i++) if (c.pressed('slot' + i)) this.setWeapon(WEAPON_ORDER[i]);

    const left = c.held('left'), right = c.held('right');
    const attackPressed = c.pressed('attack');
    // standing on a standable boss's head: snap onto it and ride along
    const pb = p.body;
    if (this.standingOn) {
      const e = this.standingOn, eb = e.body;
      if (!e.active || !eb || pb.right < eb.left + 4 || pb.left > eb.right - 4 || pb.velocity.y < -50) this.standingOn = null;
      else { p.x += e.x - (e.lastX ?? e.x); p.y += eb.top - pb.bottom; p.body.y += eb.top - pb.bottom; if (pb.velocity.y > eb.velocity.y) p.setVelocityY(Math.min(0, eb.velocity.y)); }
    } else if (pb.velocity.y >= 0) {
      const e = this.enemies.getChildren().find(e => e.active && e.def.standable && e.body && pb.right > e.body.left + 4 && pb.left < e.body.right - 4 &&
        pb.bottom >= e.body.top - 4 && pb.bottom <= e.body.top + 14);
      if (e) { this.standingOn = e; p.y += e.body.top - pb.bottom; p.body.y += e.body.top - pb.bottom; p.setVelocityY(0); }
    }
    this.enemies.getChildren().forEach(e => { e.lastX = e.x; });
    let onGround = p.body.blocked.down || p.body.touching.down || !!this.standingOn;
    // stick to the ground when walking down a slope instead of hopping off every step
    if (!onGround && this.wasGround && this.jumps === 0 && p.body.velocity.y >= 0 && t > this.knockUntil) {
      const s = this.topAt(p.x), d = s === null ? 99 : s - p.body.bottom;
      if (d > 0 && d <= 12) { p.y += d; p.body.y += d; onGround = true; }
    }
    this.wasGround = onGround;
    if (c.pressed('jump')) this.jumpBuf = t + 130;
    if (onGround) { this.jumps = 0; this.lastGround = t; }

    // grabbed by Gayansh: mash to escape
    if (this.grabbedBy) {
      const g = this.grabbedBy;
      if (!g.active) { this.grabbedBy = null; }
      else {
        p.setVelocity(0, 0); p.x = g.x - Math.sign(g.x - p.x || 1) * 18;
        if (attackPressed || c.pressed('left') || c.pressed('right') || c.pressed('jump')) this.mash++;
        if (t > this.nextHugDmg) { this.nextHugDmg = t + 900; this.invulnUntil = 0; this.hurtPlayer(1, g); p.setVelocity(0, 0); }
        if (this.mash >= RULES.hugMash) {
          this.grabbedBy = null; g.stunUntil = t + 2500; this.invulnUntil = t + 800;
          p.setVelocity(-Math.sign(g.x - p.x || 1) * 350, -250);
          this.say(g, '!', 600);
        }
        this.tickEnemies(t);
        return;
      }
    }

    // duck (+ jump = drop through a ledge)
    const wantDuck = onGround && c.held('down');
    if (wantDuck !== this.ducking) { this.ducking = wantDuck; this.setPlayerBody(); }
    const top = this.topAt(p.x), ledge = onGround && this.onLedge(), onSolid = onGround && !ledge && top !== null && Math.abs(p.body.bottom - top) < 10;
    if (this.ducking && c.pressed('jump') && ledge) {
      this.dropUntil = t + 250; this.jumpBuf = 0; this.ducking = false; this.setPlayerBody(); p.y += 4;
    }

    // move
    if (t < this.knockUntil || t < this.dashUntil) { /* keep velocity */ }
    else if (this.ducking) p.setVelocityX(0);
    else if (left) { p.setVelocityX(-PLAYER.speed * c.speed() + this.pullX); this.facing = -1; }
    else if (right) { p.setVelocityX(PLAYER.speed * c.speed() + this.pullX); this.facing = 1; }
    else p.setVelocityX(this.pullX);
    this.pullX = 0;

    // wall contact (blocked, or a terrain face within a few px): wall jump works even without
    // holding toward the wall; holding toward it also slides slowly down
    const wl = pb.blocked.left || this.wallAt(pb.left - 4), wr = pb.blocked.right || this.wallAt(pb.right + 4);
    if (!onGround && (wl || wr)) {
      this.wallDir = wr ? 1 : -1; this.wallUntil = t + 170;
      if (((wr && right) || (wl && left)) && pb.velocity.y > 90) {
        p.setVelocityY(90);
        if (t > (this.slideDust || 0)) { this.slideDust = t + 110; this.dust(wr ? pb.right : pb.left, p.y); }
      }
    }
    p.setFlipX(this.facing < 0);

    if (c.pressed('dash') && t > this.dashReady && !this.ducking) {
      p.setVelocity(this.facing * PLAYER.dashSpeed, 0);
      this.dashUntil = t + PLAYER.dashMs; this.dashReady = t + PLAYER.dashCd;
      p.setAlpha(0.6); this.time.delayedCall(PLAYER.dashMs, () => p.setAlpha(1));
    }
    if (!this.ducking && t < this.jumpBuf) {
      if (onGround || (this.jumps === 0 && t - this.lastGround < 110)) {          // ground / coyote jump
        p.setVelocityY(-PLAYER.jump); this.jumps = 1; this.jumpBuf = 0; sfx(this, 'S1');
      } else if (t < this.wallUntil) {                                            // wall jump
        p.setVelocity(-this.wallDir * 300, -PLAYER.jump * 0.92); this.facing = -this.wallDir;
        this.knockUntil = t + 150; this.jumps = 1; this.wallUntil = 0; this.jumpBuf = 0; sfx(this, 'S1');
      } else if (c.pressed('jump') && PLAYER.doubleJump && this.jumps < 2) {      // double jump
        p.setVelocityY(-PLAYER.jump * 0.85); this.jumps = 2; this.jumpBuf = 0; sfx(this, 'S1');
      }
    }
    if (!c.held('jump') && p.body.velocity.y < -160 && t > this.knockUntil) p.setVelocityY(-160);
    if (attackPressed) this.attack();

    // fell into a pit: lose a heart, back to the last safe ground
    if (onSolid) { const a = this.topAt(p.x - 48), b = this.topAt(p.x + 48); if (a !== null && b !== null && Math.abs(a - top) < 20 && Math.abs(b - top) < 20) this.safeX = p.x; }
    if (p.y > VH + 40) {
      this.invulnUntil = 0; this.hurtPlayer(1, p);
      if (!this.dead) { p.setPosition(this.safeX, this.groundY(this.safeX) - 40).setVelocity(0, 0); this.knockUntil = 0; }
    }

    // animation
    if (this.anims.exists('idle')) {
      p.anims.timeScale = 1;
      if (this.ducking && this.anims.exists('duck')) p.anims.play('duck', true);
      else if (!onGround) p.anims.play(p.body.velocity.y < 0 ? 'jumpUp' : 'fall', true);
      else if (Math.abs(p.body.velocity.x) > 10) { p.anims.play('run', true); p.anims.timeScale = Math.max(0.5, Math.abs(p.body.velocity.x) / PLAYER.speed); }
      else p.anims.play('idle', true);
    }

    this.updateHammer(t);
    this.updatePets(t);
    this.tickEnemies(t);

    this.checkCheckpoint();
    if (!this.arenaOn && p.x > LEVEL_LEN + 80) this.startBoss();
  }

  // ---- Meow's cats: four ways to attack
  updateCat(e, t, dx, dist) {
    const k = CAT_KINDS[e.kind], dir = Math.sign(dx) || 1, ground = e.body.blocked.down;
    const keepAway = keep => { e.setVelocityX(dist < keep - 40 ? -dir * k.speed : dist > keep + 60 ? dir * k.speed : 0); };
    const flash = on => { if (on) e.setTint(0xff7a3a); else if (e.baseTint) e.setTint(e.baseTint); else e.clearTint(); };
    e.facing = dir;
    if (e.kind === 'pounce') {
      if (e.state === 'pounce') { if (ground && t > e.until) e.state = 'idle'; return; }
      if (ground && dist < k.leapRange && t > e.nextAttack) {                    // leap at Dhruv
        e.nextAttack = t + k.cd; e.state = 'pounce'; e.until = t + 200;
        e.setVelocity(dir * Math.min(320, dist * 2.2), -430); this.say(e, '!', 400, '#ffb070');
      } else e.setVelocityX(dir * k.speed);
    } else if (e.kind === 'spit') {
      keepAway(k.keep);
      if (dist < 460 && t > e.nextAttack) {                                     // hairball in an arc
        e.nextAttack = t + k.cd;
        const p = this.player, T = 0.75, g = this.physics.world.gravity.y;
        const h = this.physics.add.image(e.x, e.y - 8, 'fx_dot').setTint(0x7a5a3a).setScale(1.3).setDepth(6);
        this.enemyShots.add(h); h.body.setAllowGravity(true); h.dmg = 1;
        h.setVelocity((p.x - e.x) / T, (p.y - (e.y - 8)) / T - 0.5 * g * T);
        this.time.delayedCall(2200, () => h.active && h.destroy());
        this.say(e, 'hck', 400, '#9fe08a');
      }
    } else if (e.kind === 'scratch') {
      if (e.state === 'windup') { e.setVelocityX(0); if (t > e.until) { e.state = 'lunge'; e.until = t + 230; flash(false); e.setVelocityX(e.facing0 * k.lunge);
          const fx = this.add.image(e.x + e.facing0 * 30, e.y, 'fx_slash').setTint(0xff6060).setDisplaySize(50, 34).setFlipX(e.facing0 < 0).setDepth(7);
          this.tweens.add({ targets: fx, alpha: 0, x: fx.x + e.facing0 * 40, duration: 220, onComplete: () => fx.destroy() }); }
        return; }
      if (e.state === 'lunge') { e.setVelocityX(e.facing0 * k.lunge); if (t > e.until) { e.state = 'recover'; e.until = t + 500; } return; }
      if (e.state === 'recover') { e.setVelocityX(0); if (t > e.until) e.state = 'idle'; return; }
      if (dist < k.range + 60 && t > e.nextAttack && ground) {                  // crouch (flash), then lunge
        e.nextAttack = t + k.cd; e.state = 'windup'; e.until = t + k.windup; e.facing0 = dir; flash(true);
      } else e.setVelocityX(dir * k.speed);
    } else if (e.kind === 'yowl') {
      keepAway(k.keep);
      if (dist < 520 && t > e.nextAttack && ground) {                          // sound wave along the ground
        e.nextAttack = t + k.cd; this.say(e, 'MRAOWW!', 700, '#e8a0e8');
        const w = this.enemyShots.create(e.x + dir * 16, this.groundY(e.x) - 12, 'fx_wave');
        w.dmg = 1; w.wave = true; w.setTint(0xe8a0e8); w.setVelocityX(dir * k.wave);
        this.time.delayedCall(2600, () => w.active && w.destroy());
        const ring = this.add.image(e.x, e.y, 'fx_ring').setTint(0xe8a0e8).setScale(0.3).setDepth(6);
        this.tweens.add({ targets: ring, scale: 1.2, alpha: 0, duration: 400, onComplete: () => ring.destroy() });
      }
    }
  }

  tickEnemies(t) { this.enemies.getChildren().slice().forEach(e => e.active && this.updateEnemy(e, t)); }

  updateHammer(t) {
    const h = this.hammerOut; if (!h) return;
    const p = this.player;
    if (t > h.nextTrail) {                                        // spinning after-images
      h.nextTrail = t + 35;
      const g = this.add.image(h.x, h.y, h.texture.key).setDisplaySize(26, 26).setAngle(h.angle).setAlpha(0.45).setTint(0xffd9a0).setDepth(5);
      this.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
    }
    if (t > h.returnAt) {
      if (!h.returning) { h.returning = true; h.hit.clear(); }
      this.physics.moveToObject(h, p, 620);
      if (Phaser.Math.Distance.Between(h.x, h.y, p.x, p.y) < 26) { this.impact(p.x + this.facing * 10, p.y - 8, 0.5); this.pose(-5, 80); h.destroy(); this.hammerOut = null; return; }
    }
    this.enemies.getChildren().slice().forEach(e => {
      if (e.active && !h.hit.has(e) && Phaser.Geom.Intersects.RectangleToRectangle(h.getBounds(), e.getBounds())) {
        h.hit.add(e); this.damageEnemy(e, WEAPONS.hammer.dmg, Math.sign(h.body.velocity.x) * 200);
      }
    });
  }

}

// =====================================================================
class Pause extends Phaser.Scene {
  constructor() { super('Pause'); }
  init(d) { this.level = d.level; }
  create() {
    this.add.rectangle(0, 0, VW, VH, 0x000000, 0.72).setOrigin(0);
    this.add.text(VW / 2, 60, 'PAUSED', TXT(34, '#ffd27a')).setOrigin(0.5);
    this.items = [['Resume', () => this.resume()], ['Restart level', () => this.go('Level', { level: this.level })], ['Quit to map', () => this.go('Map', { level: this.level })]];
    this.texts = this.items.map(([label, fn], i) => {
      const tx = this.add.text(VW / 2, 130 + i * 38, label, TXT(20)).setOrigin(0.5).setInteractive({ useHandCursor: true });
      tx.on('pointerover', () => this.select(i)); tx.on('pointerdown', fn);
      return tx;
    });
    this.add.text(VW / 2, 345, CONTROLS_HELP, TXT(12, '#bbb')).setOrigin(0.5);
    this.ctl = new Controls(this);
    this.select(0);
  }
  select(i) { this.sel = i; this.texts.forEach((t, j) => t.setColor(j === i ? '#ffd27a' : '#fff').setText((j === i ? '▶ ' : '') + this.items[j][0])); }
  resume() { this.scene.resume('Level'); this.scene.stop(); }
  go(key, data) { this.scene.stop('Level'); this.scene.start(key, data); }
  update() {
    const c = this.ctl; c.poll();
    if (c.pressed('pause') || c.pressed('back')) return this.resume();
    if (c.pressed('up') || c.pressed('down')) { this.select((this.sel + (c.pressed('up') ? -1 : 1) + this.items.length) % this.items.length); sfx(this, 'S13', { volume: 0.3 }); }
    if (c.pressed('confirm') || c.pressed('attack')) this.items[this.sel][1]();
  }
}

// =====================================================================
class GameOver extends Phaser.Scene {
  constructor() { super('GameOver'); }
  init(d) { this.level = d.level; this.boss = !!d.boss; this.checkpoint = !!d.checkpoint; }
  create() {
    this.sound.stopAll();
    this.cameras.main.setBackgroundColor('#140808');
    this.add.text(VW / 2, 190, TEXT.gameOver, TXT(34, '#ff6b6b')).setOrigin(0.5);
    if (this.boss) {                                               // lost to the boss: back to the map
      const t = this.add.text(VW / 2, 270, TOUCH_ON ? '[ Back to map ]' : 'ENTER / A  back to map', TXT(18)).setOrigin(0.5);
      t.setInteractive().on('pointerup', () => this.toMap());
      this.add.text(VW / 2, 310, `${LEVELS[this.level].name} is waiting for you on the map`, TXT(13, '#bbb')).setOrigin(0.5);
    } else {                                                       // lost in the level: retry (from the flag if reached)
      const where = this.checkpoint ? 'the checkpoint' : 'the start';
      if (TOUCH_ON) {
        this.add.text(VW / 2 - 110, 270, '[ Retry ]', TXT(22)).setOrigin(0.5).setInteractive().on('pointerup', () => this.retry());
        this.add.text(VW / 2 + 110, 270, '[ Map ]', TXT(22)).setOrigin(0.5).setInteractive().on('pointerup', () => this.toMap());
      } else this.add.text(VW / 2, 270, 'ENTER / A  retry   ·   ESC / B  map', TXT(18)).setOrigin(0.5);
      this.add.text(VW / 2, 310, `Retry starts from ${where}`, TXT(13, '#bbb')).setOrigin(0.5);
    }
    this.ctl = new Controls(this);
  }
  retry() { this.scene.start('Level', { level: this.level, checkpoint: this.checkpoint }); }
  toMap() { this.scene.start('Map', { level: this.level }); }       // back to the map, on the level Dhruv died in
  update() {
    const c = this.ctl; c.poll();
    if (this.boss) { if (c.pressed('confirm') || c.pressed('back')) this.toMap(); return; }
    if (c.pressed('confirm')) this.retry(); else if (c.pressed('back')) this.toMap();
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO,
  width: VW, height: VH,
  pixelArt: true,
  backgroundColor: '#000',
  physics: { default: 'arcade', arcade: { gravity: { y: 1100 }, debug: false, overlapBias: 8 } },
  input: { gamepad: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Title, MapScene, LevelScene, Pause, GameOver, TouchScene],
});
