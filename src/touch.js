// ============================================================
//  Mobile touch controls: floating joystick (left half) + buttons (right side).
//  Runs as an overlay scene above every other scene. Only shown on touch screens.
//  Feeds window.TOUCH, which Controls (controls.js) merges with keyboard + gamepad,
//  so it behaves exactly like a gamepad: JUMP = A (also confirm), DASH = B (also back).
// ============================================================
window.TOUCH = {};
window.TOUCH_ON = false;

const TOUCH_BUTTONS = [
  { id: 'jump',   label: 'JUMP', x: 728, y: 398, r: 46 },
  { id: 'attack', label: 'HIT',  x: 626, y: 420, r: 40 },
  { id: 'dash',   label: 'DASH', x: 718, y: 290, r: 32 },
  { id: 'swap',   label: '⇄',    x: 616, y: 320, r: 26 },
  { id: 'pause',  label: 'II',   x: 428, y: 26,  r: 20 },
  { id: 'full',   label: '⛶',    x: 372, y: 26,  r: 20 },
];
const JOY_R = 56;               // knob travel radius
const JOY_ZONE = 400;           // joystick works anywhere on the left half

class TouchScene extends Phaser.Scene {
  constructor() { super({ key: 'Touch', active: false }); }
  create() {
    this.input.addPointer(3);                                   // up to 4 fingers at once
    this.ui = this.add.container(0, 0).setDepth(1000).setVisible(false);
    this.btns = TOUCH_BUTTONS.map(b => {
      const c = this.add.circle(b.x, b.y, b.r, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.45);
      const t = this.add.text(b.x, b.y, b.label, TXT(b.r > 30 ? 15 : 13)).setOrigin(0.5).setAlpha(0.8);
      this.ui.add([c, t]);
      return { ...b, c };
    });
    this.base = this.add.circle(0, 0, JOY_R + 14, 0xffffff, 0.1).setStrokeStyle(2, 0xffffff, 0.35);
    this.knob = this.add.circle(0, 0, 26, 0xffffff, 0.35);
    this.hint = this.add.circle(130, 380, JOY_R + 14, 0xffffff, 0.06).setStrokeStyle(2, 0xffffff, 0.2);
    this.hintT = this.add.text(130, 380, 'MOVE', TXT(13)).setOrigin(0.5).setAlpha(0.5);
    this.ui.add([this.hint, this.hintT, this.base, this.knob]);
    this.joy = null;                                            // { id, x, y } while a finger holds the stick
    this.rotate = this.add.text(VW / 2, VH / 2, 'Turn your phone sideways ↻', TXT(26, '#ffd27a')).setOrigin(0.5).setDepth(1001).setVisible(false);
    this.rotateBg = this.add.rectangle(0, 0, VW, VH, 0x000000, 0.85).setOrigin(0).setDepth(1000).setVisible(false);

    const turnOn = () => { if (!TOUCH_ON) { window.TOUCH_ON = true; this.ui.setVisible(true); } };
    if (this.sys.game.device.input.touch && matchMedia('(pointer: coarse)').matches) turnOn();
    window.addEventListener('touchstart', turnOn, { passive: true });

    this.input.on('pointerdown', p => {
      if (!TOUCH_ON) return;
      const hit = this.btns.find(b => Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r + 8);
      if (hit && hit.id === 'full') return this.toggleFullscreen();
      if (!hit && !this.joy && p.x < JOY_ZONE) this.joy = { id: p.id, x: p.x, y: p.y };
    });
    this.input.on('pointerup', p => { if (this.joy && this.joy.id === p.id) this.joy = null; });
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
      // joystick
      const jp = this.joy && fingers.find(p => p.id === this.joy.id);
      if (this.joy && !jp) this.joy = null;
      if (jp) {
        let dx = jp.x - this.joy.x, dy = jp.y - this.joy.y;
        const d = Math.hypot(dx, dy);
        if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
        T.left = dx < -JOY_R * 0.35; T.right = dx > JOY_R * 0.35;
        T.down = dy > JOY_R * 0.55; T.up = dy < -JOY_R * 0.55;
        this.base.setPosition(this.joy.x, this.joy.y).setVisible(true);
        this.knob.setPosition(this.joy.x + dx, this.joy.y + dy).setVisible(true);
      } else { this.base.setVisible(false); this.knob.setVisible(false); }
      this.hint.setVisible(!jp); this.hintT.setVisible(!jp);
      // buttons (several at once: e.g. jump + attack)
      this.btns.forEach(b => {
        const down = fingers.some(p => (!this.joy || p.id !== this.joy.id) && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r + 8);
        if (b.id !== 'full') T[b.id] = down;
        b.c.setFillStyle(0xffffff, down ? 0.4 : 0.12);
      });
    }
    window.TOUCH = T;
    this.scene.bringToTop();
  }
}
