// ============================================================
//  Mobile touch controls, Roblox-style dynamic thumbstick + round icon buttons.
//  - Thumbstick rests faded in the bottom-left. Put your left thumb down anywhere on the left
//    half: the stick jumps there. Drag past the ring and the ring follows your thumb.
//    Analog: a small push walks, a full push runs (TOUCH.ax, -1..1).
//  - Right side: big JUMP (arrow), HIT (shows your current weapon), DASH, switch weapon.
//  Runs as an overlay scene above every other scene. Only shown on touch screens.
//  Feeds window.TOUCH, which Controls (controls.js) merges with keyboard + gamepad,
//  so menus work like a gamepad: JUMP = A (confirm), DASH = B (back).
// ============================================================
window.TOUCH = {};
window.TOUCH_ON = false;

const TOUCH_BUTTONS = [
  { id: 'jump',   icon: 'ico_jump', x: 728, y: 398, r: 46 },
  { id: 'attack', icon: 'W0',       x: 628, y: 422, r: 38 },
  { id: 'dash',   icon: 'ico_dash', x: 720, y: 296, r: 30 },
  { id: 'swap',   icon: 'ico_swap', x: 622, y: 330, r: 24 },
  { id: 'pause',  icon: 'ico_pause', x: 428, y: 26, r: 20 },
  { id: 'full',   icon: 'ico_full', x: 372, y: 26,  r: 20 },
];
const JOY_R = 54;               // thumb travel radius
const JOY_REST = { x: 112, y: 386 };
const JOY_ZONE = 400;           // thumbstick works anywhere on the left half

class TouchScene extends Phaser.Scene {
  constructor() { super({ key: 'Touch', active: false }); }
  makeIcons() {
    const g = this.make.graphics({ add: false }), W = 0xffffff;
    const icon = (key, draw) => { g.clear(); draw(); g.generateTexture(key, 40, 40); };
    icon('ico_jump', () => { g.fillStyle(W); g.fillTriangle(20, 6, 6, 22, 34, 22); g.fillRect(14, 21, 12, 13); });
    icon('ico_dash', () => { g.fillStyle(W); [6, 18].forEach(x => g.fillTriangle(x, 8, x + 14, 20, x, 32)); });
    icon('ico_swap', () => {
      g.fillStyle(W); g.fillRect(8, 12, 18, 4); g.fillTriangle(26, 6, 34, 14, 26, 22);
      g.fillRect(14, 26, 18, 4); g.fillTriangle(14, 20, 6, 28, 14, 36);
    });
    icon('ico_pause', () => { g.fillStyle(W); g.fillRect(12, 10, 6, 20); g.fillRect(23, 10, 6, 20); });
    icon('ico_full', () => {
      g.lineStyle(4, W); [[8, 8, 1, 1], [32, 8, -1, 1], [8, 32, 1, -1], [32, 32, -1, -1]].forEach(([x, y, sx, sy]) => {
        g.lineBetween(x, y, x + 8 * sx, y); g.lineBetween(x, y, x, y + 8 * sy);
      });
    });
    g.destroy();
  }
  create() {
    this.input.addPointer(3);                                   // up to 4 fingers at once
    this.makeIcons();
    this.ui = this.add.container(0, 0).setDepth(1000).setVisible(false);
    this.btns = TOUCH_BUTTONS.map(b => {
      const c = this.add.circle(b.x, b.y, b.r, 0x000000, 0.32).setStrokeStyle(2, 0xffffff, 0.55);
      const ic = this.add.image(b.x, b.y, b.icon).setAlpha(0.9);
      ic.setScale((b.r * 1.15) / Math.max(ic.width, ic.height));
      this.ui.add([c, ic]);
      return { ...b, c, ic };
    });
    // thumbstick: outer ring + inner thumb (dark, see-through, white edge)
    this.base = this.add.circle(JOY_REST.x, JOY_REST.y, JOY_R + 12, 0x000000, 0.28).setStrokeStyle(3, 0xffffff, 0.5);
    this.knob = this.add.circle(JOY_REST.x, JOY_REST.y, 24, 0x000000, 0.5).setStrokeStyle(2, 0xffffff, 0.8);
    this.ui.add([this.base, this.knob]);
    this.rest();
    this.joy = null;                                            // { id, x, y } = finger id + ring centre
    this.rotate = this.add.text(VW / 2, VH / 2, 'Turn your phone sideways ↻', TXT(26, '#ffd27a')).setOrigin(0.5).setDepth(1001).setVisible(false);
    this.rotateBg = this.add.rectangle(0, 0, VW, VH, 0x000000, 0.85).setOrigin(0).setDepth(1000).setVisible(false);

    const turnOn = () => { if (!TOUCH_ON) { window.TOUCH_ON = true; this.ui.setVisible(true); } };
    if (this.sys.game.device.input.touch && matchMedia('(pointer: coarse)').matches) turnOn();
    window.addEventListener('touchstart', turnOn, { passive: true });

    this.input.on('pointerdown', p => {
      if (!TOUCH_ON) return;
      const hit = this.btns.find(b => Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r + 8);
      if (hit && hit.id === 'full') return this.toggleFullscreen();
      if (!hit && !this.joy && p.x < JOY_ZONE) {
        const R = JOY_R + 12;                                   // keep the ring fully on screen
        this.joy = { id: p.id, x: Phaser.Math.Clamp(p.x, R, JOY_ZONE - R), y: Phaser.Math.Clamp(p.y, R + 50, VH - R) };
        this.tweens.killTweensOf([this.base, this.knob]);
        this.base.setAlpha(1); this.knob.setAlpha(1);
      }
    });
    this.input.on('pointerup', p => { if (this.joy && this.joy.id === p.id) { this.joy = null; this.rest(true); } });
  }
  rest(animate) {                                               // stick goes back to its corner, faded
    const to = { x: JOY_REST.x, y: JOY_REST.y };
    if (animate) {
      this.tweens.add({ targets: [this.base, this.knob], ...to, duration: 140, ease: 'Quad.out' });
      this.tweens.add({ targets: [this.base, this.knob], alpha: 0.55, duration: 200 });
    } else { this.base.setPosition(to.x, to.y).setAlpha(0.55); this.knob.setPosition(to.x, to.y).setAlpha(0.55); }
  }
  toggleFullscreen() {
    const s = this.scale;
    if (s.isFullscreen) s.stopFullscreen();
    else { s.startFullscreen(); try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { } }
  }
  update() {
    const portrait = TOUCH_ON && window.innerHeight > window.innerWidth;
    this.rotate.setVisible(portrait); this.rotateBg.setVisible(portrait);
    const T = {};
    if (TOUCH_ON) {
      const fingers = this.input.manager.pointers.filter(p => p.isDown);
      const jp = this.joy && fingers.find(p => p.id === this.joy.id);
      if (this.joy && !jp) { this.joy = null; this.rest(true); }
      if (jp) {
        let dx = jp.x - this.joy.x, dy = jp.y - this.joy.y, d = Math.hypot(dx, dy);
        if (d > JOY_R) {                                        // ring follows the thumb (dynamic thumbstick)
          this.joy.x = jp.x - dx / d * JOY_R; this.joy.y = jp.y - dy / d * JOY_R;
          this.joy.x = Math.min(this.joy.x, JOY_ZONE); dx = jp.x - this.joy.x; dy = jp.y - this.joy.y; d = Math.hypot(dx, dy);
          if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
        }
        const ax = dx / JOY_R, ay = dy / JOY_R;
        T.ax = Math.abs(ax) < 0.18 ? 0 : ax;                     // analog x with a small dead zone
        T.left = T.ax < 0; T.right = T.ax > 0;
        T.down = ay > 0.6 && Math.abs(ay) > Math.abs(ax);       // duck: mostly-down push
        T.up = ay < -0.6 && Math.abs(ay) > Math.abs(ax);
        this.base.setPosition(this.joy.x, this.joy.y);
        this.knob.setPosition(this.joy.x + dx, this.joy.y + dy);
      }
      // HIT button shows the weapon in hand
      const lv = this.scene.get('Level'), atk = this.btns[1];
      const wIcon = lv && lv.sys.isActive() && WEAPONS[lv.weapon] ? WEAPONS[lv.weapon].icon : 'W0';
      if (atk.ic.texture.key !== wIcon) { atk.ic.setTexture(wIcon); atk.ic.setScale((atk.r * 1.15) / Math.max(atk.ic.width, atk.ic.height)); }
      // buttons (several at once: e.g. jump + attack)
      this.btns.forEach(b => {
        const down = fingers.some(p => (!this.joy || p.id !== this.joy.id) && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r + 8);
        if (b.id !== 'full') T[b.id] = down;
        b.c.setFillStyle(down ? 0xffffff : 0x000000, down ? 0.35 : 0.32).setScale(down ? 0.92 : 1);
        b.ic.setAlpha(down ? 1 : 0.9);
      });
    }
    window.TOUCH = T;
    this.scene.bringToTop();
  }
}
