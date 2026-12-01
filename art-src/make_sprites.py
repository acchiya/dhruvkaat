"""Original sprites for Dhruvkaat in a dark, hand-drawn pixel style.
Draws each frame as vector shapes at 4x, then shrinks to game size, snaps to a muted palette
and adds a 1px dark outline, so detail stays at 1 game pixel (pixel art, not blocky).

Run:  python3 art-src/make_sprites.py      -> writes assets/images/{N2,N4,M3,M4,M5,W0,W1,W2,W3,W5,W6}.png
Characters face LEFT (the game flips them when they walk right).
"""
import math
from PIL import Image, ImageDraw

S = 4                                         # supersampling factor
OUT = 'assets/images/'
INK = (20, 14, 22)                            # outline colour


class Pen:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def _p(self, pts): return [(x * S, y * S) for x, y in pts]
    def ell(self, x0, y0, x1, y1, c): self.d.ellipse([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], fill=c)
    def rect(self, x0, y0, x1, y1, c): self.d.rectangle([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], fill=c)
    def poly(self, pts, c): self.d.polygon(self._p(pts), fill=c)
    def line(self, pts, wdt, c):
        pts = self._p(pts)
        self.d.line(pts, fill=c, width=int(wdt * S), joint='curve')
        r = wdt * S / 2
        for x, y in (pts[0], pts[-1]): self.d.ellipse([x - r, y - r, x + r, y + r], fill=c)

    def finish_soft(self):
        """Less blocky: keep soft (partly transparent) edge pixels and outline with a darker shade
        of the neighbouring colour instead of solid black."""
        small = self.im.resize((self.w, self.h), Image.BOX)
        px = small.load()
        for y in range(self.h):
            for x in range(self.w):
                r, g, b, a = px[x, y]
                if a < 36: px[x, y] = (0, 0, 0, 0)
                elif a > 215: px[x, y] = (r, g, b, 255)
        out = small.copy(); po = out.load()
        for y in range(self.h):
            for x in range(self.w):
                if px[x, y][3] > 120: continue
                nb = [px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                      if 0 <= x + dx < self.w and 0 <= y + dy < self.h and px[x + dx, y + dy][3] > 215]
                if nb:
                    r = sum(c[0] for c in nb) // len(nb); g = sum(c[1] for c in nb) // len(nb); b = sum(c[2] for c in nb) // len(nb)
                    po[x, y] = (int(r * 0.32) + 8, int(g * 0.28) + 6, int(b * 0.32) + 10, 235)
        return out

    def finish(self, outline=True):
        small = self.im.resize((self.w, self.h), Image.BOX)
        px = small.load()
        for y in range(self.h):                   # hard alpha: crisp pixel edges
            for x in range(self.w):
                r, g, b, a = px[x, y]
                px[x, y] = (r, g, b, 255) if a >= 110 else (0, 0, 0, 0)
        if outline:
            out = small.copy(); po = out.load()
            for y in range(self.h):
                for x in range(self.w):
                    if px[x, y][3]: continue
                    if any(0 <= x + dx < self.w and 0 <= y + dy < self.h and px[x + dx, y + dy][3]
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        po[x, y] = INK + (255,)
            small = out
        return small


def sheet(frames, path):
    w, h = frames[0].size
    s = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames): s.paste(f, (i * w, 0))
    s.save(OUT + path)
    return s


# ---------------------------------------------------------------- Monkey (rhesus macaque, runs on all fours)
def monkey(ph):
    p = Pen(40, 34)
    fur, furD, furL, face = (122, 92, 68), (84, 62, 48), (160, 128, 96), (214, 150, 132)
    t = ph * math.pi / 2
    # tail curling up behind (right side)
    p.line([(31, 17), (36, 13 + math.sin(t) * 1.5), (37, 7), (34, 4)], 2.2, furD)
    # far legs (darker)
    for k, base in ((0, 12), (1, 27)):
        sw = math.sin(t + k * math.pi + math.pi) * 3.5
        p.line([(base, 20), (base + sw * 0.4, 25), (base + sw, 31)], 2.6, furD)
    # body
    p.ell(9, 11, 33, 24, fur)
    p.ell(12, 17, 30, 24, furL)                    # belly
    p.ell(29, 15, 34, 21, (196, 110, 110))         # red rump
    # near legs
    for k, base in ((0, 14), (1, 28)):
        sw = math.sin(t + k * math.pi) * 3.5
        p.line([(base, 19), (base + sw * 0.4, 25), (base + sw, 31)], 2.8, fur)
        p.ell(base + sw - 2, 30, base + sw + 2, 32.5, furD)
    # head (bobs while running)
    hy = 1.2 * math.sin(t * 2)
    p.ell(2, 5 + hy, 15, 18 + hy, fur)
    p.ell(1, 4 + hy, 6, 9 + hy, furD)              # ear
    p.ell(2, 9 + hy, 11, 17 + hy, face)            # face
    p.ell(1, 12 + hy, 6, 16 + hy, (198, 130, 116)) # muzzle
    p.rect(4, 10 + hy, 6, 12 + hy, INK)            # eye
    p.rect(8, 10 + hy, 9, 11 + hy, INK)
    p.line([(3, 9 + hy), (10, 8.5 + hy)], 1, furD) # brow
    p.rect(2, 15 + hy, 4, 16 + hy, (120, 60, 60))  # mouth
    p.line([(6, 4 + hy), (12, 4.5 + hy)], 1.2, furL)  # head-top highlight
    return p.finish()


# ---------------------------------------------------------------- shared: a grown-up figure facing left
def shade(c, f): return tuple(max(0, min(255, int(v * f))) for v in c[:3])

def limb(p, pts, w, c, hi=None):
    p.line(pts, w, c)
    if hi: p.line([(x - w * 0.18, y) for x, y in pts], max(0.6, w * 0.3), hi)


# ---------------------------------------------------------------- Aunty: campus security guard in khaki
def aunty(ph):
    p = Pen(46, 68)
    kh, khD, khL = (156, 134, 88), (112, 94, 58), (196, 176, 128)
    skin, skinD, hair, shoe = (172, 118, 88), (132, 86, 64), (34, 26, 28), (28, 24, 26)
    # legs: khaki trousers, black shoes
    limb(p, [(25, 44), (26, 55), (27, 64)], 6.0, khD)
    limb(p, [(20, 44), (19, 55), (18, 64)], 6.2, kh, khL)
    p.ell(12, 62, 22, 67, shoe); p.ell(23, 62, 32, 67, shoe)
    # body: khaki shirt (a bit round), black belt with buckle
    p.poly([(13, 24), (32, 24), (34, 44), (12, 44)], kh)
    p.ell(11, 30, 35, 47, kh)
    p.poly([(28, 25), (32, 24), (34, 44), (30, 44)], khD)          # shading
    p.rect(12, 41, 35, 44.5, (36, 30, 28)); p.rect(21, 41.3, 24, 44.2, (200, 170, 90))
    p.rect(15, 28, 20, 33, khD); p.rect(15, 28, 20, 29.2, khL)     # pocket
    p.line([(22, 25), (22, 41)], 0.7, khD)                         # buttons line
    for yb in (28, 32, 36): p.ell(21.4, yb, 22.8, yb + 1.4, (210, 190, 140))
    p.rect(12, 24, 17, 26, khL); p.rect(29, 24, 34, 26, khL)       # epaulettes
    p.ell(16, 21, 29, 27, skin)                                    # neck
    p.line([(17, 25), (21, 33), (25, 25)], 0.7, (190, 40, 40))     # whistle lanyard
    p.ell(20, 32, 23, 35, (200, 200, 205))                         # whistle
    # far arm: hand on hip
    limb(p, [(31, 27), (37, 35), (32, 40)], 4.0, khD)
    # head with cap
    p.ell(15, 8, 29, 24, skin)
    p.ell(14.5, 15, 18, 20, skinD)                                 # cheek shade
    p.ell(25, 12, 32, 20, hair)                                    # bun at the back
    p.poly([(13, 11), (31, 9), (31, 13), (13, 14)], khD)           # cap band
    p.ell(14, 3, 31, 13, kh)                                       # cap crown
    p.poly([(9, 12), (17, 11), (17, 14), (10, 14)], (40, 34, 30))  # visor (points left)
    p.ell(20, 5, 24, 9, (210, 180, 90))                            # badge
    p.rect(16, 16, 18, 18, INK); p.rect(21, 16, 23, 18, INK)       # eyes
    p.line([(15.5, 15), (18.5, 14.6)], 0.8, hair); p.line([(20.5, 14.6), (23.5, 15)], 0.8, hair)
    p.line([(17, 21.5), (20, 21)], 1, (130, 60, 56))               # stern mouth
    # near arm with lathi (bamboo stick): raised then pointing
    if ph == 0:
        limb(p, [(17, 27), (11, 23), (9, 15)], 4.2, kh, khL); p.ell(7, 12, 11, 16, skin)
        p.line([(12, 22), (4, 2)], 2.2, (150, 104, 52)); p.line([(11.5, 20), (5, 4)], 0.7, (196, 150, 90))
    else:
        limb(p, [(17, 27), (10, 28), (5, 25)], 4.2, kh, khL); p.ell(3, 23, 7, 27, skin)
        p.line([(8, 29), (-2, 14)], 2.2, (150, 104, 52)); p.line([(7, 27), (-1, 15)], 0.7, (196, 150, 90))
    return p.finish_soft()


# ---------------------------------------------------------------- Tharki's women: tee + jeans + sneakers, sword
WOMAN = dict(skin=(196, 140, 108), skinD=(150, 100, 78), hair=(40, 26, 30), hairL=(80, 56, 52),
             top=(214, 86, 98), topD=(160, 56, 70), jeans=(64, 88, 140), jeansD=(42, 58, 98), shoe=(226, 222, 214))

# second sword woman: auburn bob, olive jacket over a white tee, black jeans, boots
WOMAN2 = dict(skin=(152, 102, 76), skinD=(114, 74, 56), hair=(104, 42, 34), hairL=(156, 76, 58),
              top=(226, 222, 210), topD=(184, 178, 166), jeans=(44, 42, 52), jeansD=(28, 27, 34), shoe=(52, 38, 32),
              jacket=(94, 106, 64), jacketD=(66, 76, 44), style='bob')

def woman(ph, n=4, wings=False, sword=True, glow=None, W=46, H=66, k=1.0, c=WOMAN):
    p = Pen(W, H)
    sx = lambda x: x * k + (W - 46 * k) / 2
    sy = lambda y: y * k + (H - 66 * k)
    P = lambda pts: [(sx(x), sy(y)) for x, y in pts]
    t = ph / n * 2 * math.pi
    if wings:                                                      # translucent butterfly wings from the upper back
        open_ = 0.55 + 0.45 * math.cos(t)                          # 1 = spread, ~0.1 = folded
        p.ell(sx(8), sy(10), sx(40), sy(50), glow + (34,))         # soft aura
        for dirx, alpha in ((1, 165), (-1, 120)):                  # back wing (+x), front wing (-x, fainter)
            root = (27, 26)
            def wpt(dx, dy): return (root[0] + dirx * dx * open_ + (1 - open_) * 3, root[1] + dy)
            up = [root, wpt(6, -12), wpt(15, -16), wpt(19, -9), wpt(13, -2)]
            lo = [root, wpt(12, 2), wpt(14, 9), wpt(8, 12), wpt(3, 6)]
            p.poly(P(up), glow + (alpha,)); p.poly(P(lo), glow + (alpha - 25,))
            p.line(P([root, wpt(14, -12)]), 0.7 * k, (255, 255, 255, alpha))   # vein
    # legs: jeans, sneakers (walk cycle; fairy floats with legs together)
    for leg in (1, 0):
        sw = 0 if wings else math.sin(t + leg * math.pi) * 4.5
        col, hi = (c['jeansD'], None) if leg else (c['jeans'], shade(c['jeans'], 1.45))
        knee = (22 + leg * 3 + sw * 0.5, 52)
        foot = (21 + leg * 3 + sw, 62 if not wings else 60 - leg * 2)
        limb(p, P([(22 + leg * 3, 41), knee, foot]), 5.0 * k, col, hi)
        p.ell(*[v for xy in P([(foot[0] - 4.5, foot[1] - 1.5), (foot[0] + 2.5, foot[1] + 3)]) for v in xy], c['shoe'])
    # hips + top (fitted tee)
    p.poly(P([(17.5, 36), (29.5, 36), (31, 44), (16, 44)]), c['jeans'])            # hips
    p.ell(*[v for xy in P([(15.5, 36), (31.5, 45)]) for v in xy], c['jeans'])
    # fitted top: rounded shoulders, narrower waist
    p.poly(P([(16, 25), (31, 25), (29.5, 34), (30, 39), (17.5, 39), (18, 34)]), c['top'])
    p.ell(*[v for xy in P([(15, 21), (32, 29)]) for v in xy], c['top'])
    p.poly(P([(27, 23), (31.5, 25), (29.5, 34), (30, 39), (27.5, 39)]), c['topD'])
    p.line(P([(18.5, 38.5), (29.5, 38.5)]), 0.8 * k, c['topD'])                     # hem
    if 'jacket' in c:                                              # open jacket: back panel + front edge
        p.poly(P([(24, 22), (32, 24), (31, 40), (25, 40)]), c['jacket'])
        p.poly(P([(15.5, 23), (19, 22), (18.5, 40), (16, 40)]), c['jacket'])
        p.line(P([(19, 23), (18.6, 39.5)]), 0.8 * k, c['jacketD'])
        p.rect(*[v for xy in P([(15.5, 38), (32, 40.5)]) for v in xy], c['jacketD'])
    p.ell(*[v for xy in P([(19, 18), (28, 24)]) for v in xy], c['skin'])            # neck
    # far arm
    sleeve = c.get('jacketD', c['skinD'])
    limb(p, P([(29, 24), (32, 31), (30, 37)]), 3.4 * k, sleeve)
    if 'jacket' in c: p.ell(*[v for xy in P([(28.5, 35.5), (31.5, 38.5)]) for v in xy], c['skinD'])
    # head: hair with ponytail that swings
    sway = math.sin(t) * 2
    bob = c.get('style') == 'bob'
    if bob: p.ell(*[v for xy in P([(19, 4), (31, 20)]) for v in xy], c['hair'])          # chin-length bob behind
    else: p.line(P([(28, 9), (33, 13 + sway), (35, 22 + sway)]), 3.4 * k, c['hair'])  # ponytail
    p.ell(*[v for xy in P([(16, 5), (29, 20)]) for v in xy], c['skin'])
    p.ell(*[v for xy in P([(16, 3.5), (30, 12)]) for v in xy], c['hair'])
    if bob: p.poly(P([(15.5, 6), (20, 5), (17, 11), (15, 10)]), c['hair'])               # side fringe
    p.poly(P([(26, 6), (30, 8), (29, 16 if not bob else 20), (26, 13)]), c['hair'])
    p.line(P([(18, 6), (24, 5)]), 1 * k, c['hairL'])
    p.rect(*[v for xy in P([(18, 12.5), (19.6, 14.2)]) for v in xy], INK)
    p.rect(*[v for xy in P([(21.8, 12.5), (23.4, 14.2)]) for v in xy], INK)
    p.line(P([(18.5, 17.6), (21, 17.4)]), 0.8 * k, (170, 70, 80))
    # near arm (+ sword pointing forward/down-left)
    if sword:
        swing = math.sin(t) * 1.5
        limb(p, P([(19, 24), (15, 31), (11, 32 + swing)]), 3.6 * k, c.get('jacket', c['skin']), None if 'jacket' in c else (226, 176, 144))
        if 'jacket' in c: p.ell(*[v for xy in P([(10, 30.5 + swing), (13.5, 34 + swing)]) for v in xy], c['skin'])
        p.line(P([(13, 33 + swing), (9, 31 + swing)]), 2.2 * k, (60, 44, 36))                  # grip
        p.line(P([(10.5, 29 + swing), (11.5, 35 + swing)]), 1.4 * k, (190, 160, 80))           # guard
        p.line(P([(9, 32 + swing), (-3, 41 + swing)]), 2.0 * k, (196, 204, 214))                # blade
        p.line(P([(8, 31.6 + swing), (-2, 39.4 + swing)]), 0.7 * k, (246, 248, 252))
    else:                                                          # fairy: hand out, casting
        limb(p, P([(19, 24), (14, 29), (10, 27)]), 3.4 * k, c['skin'], (226, 176, 144))
        p.ell(*[v for xy in P([(5, 23), (11, 29)]) for v in xy], glow + (200,))
    return p.finish_soft()


def fairy(ph, glow):
    return woman(ph, n=4, wings=True, sword=False, glow=glow, W=48, H=56, k=0.8)


# ---------------------------------------------------------------- Weapon icons (32x32)
def fists():
    p = Pen(32, 32); sk, skD = (196, 140, 104), (150, 100, 76)
    p.ell(6, 8, 26, 26, sk)
    for i in range(4): p.ell(7 + i * 4.6, 7, 12 + i * 4.6, 14, sk); p.line([(9 + i * 4.6, 9), (9 + i * 4.6, 12)], 0.7, skD)
    p.ell(4, 14, 13, 23, skD)                                  # thumb
    p.rect(9, 24, 23, 30, (60, 90, 120))                       # wrist wrap
    p.line([(9, 26), (23, 26)], 1, (90, 130, 170))
    return p.finish()

def gloves():
    p = Pen(32, 32); red, redD, redL = (176, 40, 40), (116, 24, 30), (226, 96, 86)
    for dx, c in ((8, redD), (0, red)):
        p.ell(3 + dx, 5 - dx / 4, 21 + dx, 23 - dx / 4, c)
        p.ell(1 + dx, 12 - dx / 4, 9 + dx, 21 - dx / 4, c)     # thumb bump
        p.rect(7 + dx, 21 - dx / 4, 18 + dx, 29 - dx / 4, (230, 226, 214))  # cuff
    p.ell(6, 7, 13, 12, redL)
    p.line([(8, 25), (17, 25)], 1, (170, 160, 150))
    return p.finish()

def belt():
    # leather strap curling like a whip, brass buckle at the end
    p = Pen(32, 32); lea, leaL = (112, 74, 44), (156, 108, 66)
    pts = [(4 + t * 0.9, 27 - 20 * math.sin(t / 26 * math.pi * 1.15) + t * 0.15) for t in range(0, 27, 2)]
    p.line(pts, 4.2, lea)
    p.line([(x, y - 1.2) for x, y in pts], 1, leaL)
    for x, y in pts[3::2]: p.ell(x - .6, y + .2, x + .6, y + 1.4, (50, 32, 22))   # holes
    x, y = pts[0]
    p.rect(x - 3, y - 4, x + 4, y + 4, (210, 170, 80)); p.rect(x - 1.5, y - 2.5, x + 2.5, y + 2.5, (0, 0, 0, 0))
    p.line([(x + 0.5, y - 3), (x + 0.5, y + 3)], 1, (150, 110, 50))
    return p.finish()

def sabal():
    # sabal: long iron digging bar, chisel point at one end
    p = Pen(32, 32); iron, ironL, ironD = (96, 100, 112), (176, 182, 192), (60, 62, 72)
    p.line([(5, 28), (27, 5)], 3.4, iron)
    p.line([(6, 26), (26, 6)], 1, ironL)
    p.poly([(25, 3), (30, 1), (29, 8)], ironD)                 # chisel tip
    p.line([(7, 23), (11, 19)], 4.2, (120, 70, 50))             # cloth grip
    p.line([(8, 22), (10, 20)], 1, (170, 110, 80))
    for k in range(3): p.ell(14 + k * 4, 13 - k * 4, 16 + k * 4, 15 - k * 4, (200, 120, 70, 255))  # sparks of rust
    return p.finish()

def hammer(size):
    p = Pen(size, size); k = size / 32
    p.line([(8 * k, 28 * k), (20 * k, 12 * k)], 3.6 * k, (130, 88, 52))
    p.line([(9 * k, 26 * k), (19 * k, 13 * k)], 1 * k, (176, 126, 80))
    p.poly([(12 * k, 4 * k), (26 * k, 14 * k), (21 * k, 21 * k), (7 * k, 11 * k)], (92, 96, 108))
    p.poly([(12 * k, 4 * k), (16 * k, 7 * k), (10 * k, 14 * k), (7 * k, 11 * k)], (160, 166, 176))
    p.line([(22 * k, 16 * k), (25 * k, 13 * k)], 1 * k, (60, 62, 72))
    return p.finish()


# ---------------------------------------------------------------- Boss power-up props (40x40)
def chicken():                       # P1: roast drumstick (Yeti)
    p = Pen(40, 40)
    p.line([(9, 31), (17, 23)], 3.4, (236, 228, 210)); p.ell(4, 29, 10, 35, (236, 228, 210)); p.ell(7, 32, 13, 38, (236, 228, 210))
    p.ell(13, 6, 35, 28, (150, 74, 30)); p.ell(14, 7, 32, 24, (196, 108, 44)); p.ell(17, 9, 26, 15, (232, 160, 80))
    for x, y in ((22, 18), (27, 13), (19, 21)): p.ell(x, y, x + 2, y + 2, (120, 56, 24))
    return p.finish_soft()

def beer_bottle():                   # P2: beer bottle (Choco)
    p = Pen(40, 40); glass, glassL = (104, 58, 22), (170, 104, 46)
    p.rect(17, 3, 23, 6, (200, 170, 70)); p.rect(18, 6, 22, 13, glass)
    p.poly([(18, 13), (22, 13), (27, 19), (13, 19)], glass); p.rect(13, 19, 27, 38, glass)
    p.rect(14, 22, 16, 36, glassL)
    p.rect(13, 24, 27, 32, (226, 214, 180)); p.rect(15, 26, 25, 30, (176, 40, 40))   # plain label
    return p.finish_soft()

def sabal_summon():                  # P3: the sabal flying back to BLDC, crackling
    p = Pen(40, 40); iron, ironL = (96, 100, 112), (190, 196, 206)
    p.ell(6, 6, 34, 34, (150, 215, 255, 50))
    for a in range(0, 360, 45):
        r0, r1 = 10, 18; ax = math.radians(a)
        p.line([(20 + r0 * math.cos(ax), 20 + r0 * math.sin(ax)), (20 + (r0 + r1) / 2 * math.cos(ax + .3), 20 + (r0 + r1) / 2 * math.sin(ax + .3)),
                (20 + r1 * math.cos(ax), 20 + r1 * math.sin(ax))], 1, (200, 236, 255))
    p.line([(8, 33), (31, 8)], 3.6, iron); p.line([(9, 31), (30, 9)], 1, ironL)
    p.poly([(29, 5), (35, 3), (34, 10)], (60, 62, 72)); p.line([(10, 29), (14, 25)], 4.2, (120, 70, 50))
    return p.finish_soft()

def energy_can():                    # P4: plain white energy-drink can (no brand)
    p = Pen(40, 40)
    p.ell(11, 4, 29, 9, (176, 180, 188)); p.rect(11, 6, 29, 35, (236, 238, 240)); p.ell(11, 32, 29, 38, (200, 204, 210))
    p.rect(11, 6, 14, 35, (255, 255, 255)); p.rect(25, 6, 29, 35, (196, 200, 208))
    for x0 in (15, 19, 23):          # lightning stripes
        p.poly([(x0 + 2, 10), (x0 - 1, 20), (x0 + 1, 20), (x0 - 2, 31), (x0 + 3, 18), (x0 + 1, 18), (x0 + 4, 10)], (150, 156, 170))
    p.ell(17, 4.5, 23, 7.5, (130, 134, 142))
    return p.finish_soft()

def swipe_phone():                   # P5: phone on a swipe-dating screen (no brand)
    p = Pen(40, 40)
    p.rect(10, 2, 30, 38, (30, 30, 36)); p.rect(12, 5, 28, 33, (250, 236, 240))
    p.rect(13, 7, 27, 25, (236, 120, 140)); p.ell(16, 9, 24, 17, (250, 200, 180)); p.ell(14, 16, 26, 26, (120, 80, 170))  # profile card
    p.ell(13, 27, 19, 33, (220, 220, 226)); p.line([(14.5, 28.5), (17.5, 31.5)], 1, (200, 60, 60)); p.line([(17.5, 28.5), (14.5, 31.5)], 1, (200, 60, 60))
    p.ell(21, 27, 27, 33, (255, 90, 120)); p.ell(22.3, 28.6, 24.3, 30.6, (255, 255, 255)); p.ell(23.7, 28.6, 25.7, 30.6, (255, 255, 255))
    p.poly([(22.4, 30), (25.6, 30), (24, 32)], (255, 255, 255))
    p.rect(18, 35, 22, 36.5, (80, 80, 90))
    return p.finish_soft()

def beer_mug():                      # P6: frothy beer mug (Tyagi)
    p = Pen(40, 40); beer, glass = (220, 160, 40), (240, 236, 220)
    p.d.arc([24 * S, 14 * S, 36 * S, 30 * S], -90, 90, fill=glass + (255,), width=3 * S)
    p.rect(8, 12, 28, 37, glass); p.rect(10, 15, 26, 35, beer); p.rect(11, 16, 13, 34, (246, 196, 80))
    for x, y, r in ((9, 9, 5), (15, 7, 6), (22, 8, 5), (27, 11, 3.5)): p.ell(x - r, y - r, x + r, y + r, (250, 248, 240))
    for x, y in ((18, 24), (21, 29), (16, 31)): p.ell(x, y, x + 1.6, y + 1.6, (255, 230, 150))
    return p.finish_soft()


# ---------------------------------------------------------------- Title logo (F1, 400x100)
def title_logo():
    from PIL import ImageFont, ImageFilter
    W, H, K = 400, 100, 2
    big = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0))
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 50 * K)
    text = 'DHRUVKAAT'
    d = ImageDraw.Draw(big)
    bx = d.textbbox((0, 0), text, font=font); tw, th = bx[2] - bx[0], bx[3] - bx[1]
    x0, y0 = (W * K - tw) // 2 - bx[0], (H * K - th) // 2 - bx[1] - 12 * K
    mask = Image.new('L', big.size, 0); ImageDraw.Draw(mask).text((x0, y0), text, font=font, fill=255)
    # gold gradient fill
    grad = Image.new('RGBA', big.size)
    gp = grad.load()
    for y in range(big.size[1]):
        t = min(1, max(0, (y - y0) / th))
        c = (int(255 - 40 * t), int(226 - 110 * t), int(130 - 90 * t), 255)
        for x in range(big.size[0]): gp[x, y] = c
    # outline + drop shadow
    thick = mask.filter(ImageFilter.MaxFilter(9))
    shadow = Image.new('RGBA', big.size, (0, 0, 0, 0)); shadow.paste((10, 6, 14, 200), (6 * K, 6 * K), thick)
    out = Image.new('RGBA', big.size, (0, 0, 0, 0))
    out.alpha_composite(shadow)
    out.paste((24, 14, 22, 255), (0, 0), thick)
    out.paste(grad, (0, 0), mask)
    # highlight band on the top of the letters
    hl = mask.copy(); ImageDraw.Draw(hl).rectangle([0, y0 + th * 0.42, big.size[0], big.size[1]], fill=0)
    out.paste((255, 246, 210, 255), (0, -2 * K), hl.point(lambda v: v // 3))
    # a sabal under the name
    dd = ImageDraw.Draw(out); yb = y0 + bx[1] + th + 16 * K
    dd.line([(70 * K, yb), (330 * K, yb - 8 * K)], fill=(24, 14, 22, 255), width=9 * K)
    dd.line([(70 * K, yb), (330 * K, yb - 8 * K)], fill=(150, 156, 170, 255), width=5 * K)
    dd.line([(70 * K, yb), (110 * K, yb - 1.2 * K)], fill=(120, 70, 50, 255), width=7 * K)
    dd.polygon([(330 * K, yb - 13 * K), (346 * K, yb - 9 * K), (330 * K, yb - 3 * K)], fill=(96, 100, 112, 255))
    return out.resize((W, H), Image.LANCZOS)


if __name__ == '__main__':
    sheet([monkey(i) for i in range(4)], 'N2.png')
    sheet([aunty(i) for i in range(2)], 'N4.png')
    sheet([woman(i) for i in range(4)], 'M3.png')
    sheet([woman(i, c=WOMAN2) for i in range(4)], 'M6.png')
    sheet([fairy(i, (255, 170, 215)) for i in range(4)], 'M4.png')       # Tharki's fairy: pink glow
    sheet([fairy(i, (150, 245, 225)) for i in range(4)], 'W5.png')       # same fairy once she's yours: teal glow
    fists().save(OUT + 'W0.png'); gloves().save(OUT + 'W1.png'); belt().save(OUT + 'W2.png')
    sabal().save(OUT + 'W3.png'); hammer(32).save(OUT + 'W6.png'); hammer(24).save(OUT + 'M5.png')
    for code, fn in (('P1', chicken), ('P2', beer_bottle), ('P3', sabal_summon), ('P4', energy_can), ('P5', swipe_phone), ('P6', beer_mug)):
        fn().save(OUT + code + '.png')
    title_logo().save(OUT + 'F1.png')
    print('sprites written')
