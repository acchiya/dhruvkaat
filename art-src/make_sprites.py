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


# ---------------------------------------------------------------- Aunty (saree, bun, bindi, chappal in hand)
def aunty(ph):
    p = Pen(46, 68)
    saree, sareeD, border = (150, 44, 96), (104, 28, 70), (226, 178, 74)
    skin, skinD, hair, blouse = (176, 122, 92), (138, 90, 68), (30, 24, 28), (44, 104, 110)
    # saree skirt (wide, to the ground)
    p.poly([(12, 34), (34, 34), (40, 67), (6, 67)], saree)
    p.poly([(6, 64), (40, 64), (40, 67), (6, 67)], border)
    p.poly([(20, 34), (26, 34), (28, 64), (18, 64)], sareeD)   # pleats
    p.line([(22, 36), (21, 63)], 0.8, (170, 60, 112))
    # blouse + torso
    p.ell(13, 22, 33, 38, blouse)
    p.rect(14, 33, 32, 38, skin)                   # midriff
    # pallu over the shoulder
    p.poly([(26, 21), (34, 24), (36, 46), (30, 44), (24, 30)], saree)
    p.line([(26, 21), (36, 45)], 1.4, border)
    # far arm on hip
    p.line([(31, 26), (37, 33), (32, 37)], 3.2, skinD)
    # head
    p.ell(14, 6, 29, 22, skin)
    p.ell(13, 4, 30, 13, hair)                     # hair parting
    p.ell(26, 3, 34, 11, hair)                     # bun
    p.rect(20, 5, 21, 9, (196, 40, 40))            # sindoor line
    p.ell(17.5, 12, 19.5, 14, (210, 40, 50))       # bindi
    p.rect(15, 14, 17, 16, INK); p.rect(20, 14, 22, 16, INK)   # eyes
    p.line([(14, 13), (23, 13)], 0.9, INK)          # specs bridge
    p.line([(16, 19), (19, 18.5)], 1, (120, 50, 50))  # mouth (mid-scold)
    p.ell(12, 15, 14, 18, (226, 178, 74))          # earring
    # near arm raising a chappal; frame 1 = wind up, frame 2 = wag
    if ph == 0:
        p.line([(16, 25), (10, 21), (8, 13)], 3.2, skin)
        p.poly([(4, 4), (11, 3), (12, 12), (5, 13)], (90, 60, 40))     # chappal
        p.line([(6, 6), (10, 9)], 1, (150, 110, 70))
    else:
        p.line([(16, 25), (8, 24), (3, 20)], 3.2, skin)
        p.poly([(0, 13), (6, 10), (9, 18), (2, 20)], (90, 60, 40))
        p.line([(2, 14), (6, 17)], 1, (150, 110, 70))
    p.line([(12, 25), (16, 23)], 1, (230, 196, 120))   # bangles
    return p.finish()


# ---------------------------------------------------------------- Female warrior (cloak, helm, spear)
def warrior(ph):
    p = Pen(46, 64)
    steel, steelD, steelL = (122, 128, 140), (78, 82, 96), (196, 202, 210)
    cloak, cloakD, sash, skin, hair = (74, 40, 70), (48, 26, 48), (176, 48, 48), (182, 130, 100), (34, 24, 30)
    t = ph * math.pi
    # cloak behind
    p.poly([(22, 14), (34, 16), (40, 52 + math.sin(t) * 2), (24, 50)], cloakD)
    # legs
    for k in (0, 1):
        sw = math.sin(t + k * math.pi) * 4
        c = steelD if k else steel
        p.line([(22 + k * 4, 40), (21 + k * 4 + sw * 0.5, 50), (20 + k * 4 + sw, 60)], 4, c)
        p.ell(16 + k * 4 + sw, 58, 24 + k * 4 + sw, 63, INK)
    # body armour
    p.poly([(15, 20), (31, 20), (30, 41), (16, 41)], steel)
    p.poly([(15, 20), (22, 20), (22, 41), (16, 41)], steelL)
    p.rect(15, 33, 31, 36, sash)
    p.poly([(25, 34), (30, 34), (33, 45), (27, 44)], sash)   # sash tail
    # spear held forward (points left)
    p.line([(1, 30), (38, 22)], 1.6, (110, 80, 54))
    p.poly([(-1, 31), (6, 27), (6, 32)], steelL)
    # arms
    p.line([(19, 23), (14, 29), (9, 29)], 3.4, steelD)
    p.line([(28, 23), (30, 29), (26, 27)], 3.2, steel)
    p.ell(7, 27, 11, 31, skin)
    # head: helm with plume, face showing
    p.ell(16, 4, 30, 20, steel)
    p.ell(15, 10, 25, 20, skin)
    p.poly([(26, 6), (40, 2), (38, 8), (28, 10)], sash)       # plume
    p.line([(28, 12), (34, 22)], 3, hair)                     # hair out the back
    p.rect(17, 13, 19, 15, INK); p.rect(21, 13, 23, 15, INK)
    p.line([(15, 10), (27, 10)], 1.6, steelL)                 # helm rim
    p.line([(18, 18), (21, 18)], 0.8, (120, 60, 60))
    return p.finish()


# ---------------------------------------------------------------- Fairies (enemy pink / friendly teal)
def fairy(ph, size, body, wing, glow):
    p = Pen(size, size)
    k = size / 30
    up = ph == 0
    # glow halo (drawn faint, survives as a soft ring of pixels)
    p.ell(5 * k, 5 * k, 25 * k, 25 * k, glow + (60,))
    wy = -4 if up else 3
    for side in (-1, 1):
        cx = 15 * k + side * 7 * k
        p.ell(cx - 6 * k, (9 + wy) * k, cx + 6 * k, (17 + wy) * k, wing)
        p.ell(cx - 4 * k, (15 + wy / 2) * k, cx + 4 * k, (21 + wy / 2) * k, wing)
    p.ell(11 * k, 13 * k, 19 * k, 25 * k, body)              # dress
    p.ell(11.5 * k, 6 * k, 18.5 * k, 13.5 * k, (232, 206, 190))  # head
    p.ell(11 * k, 5 * k, 19 * k, 9.5 * k, (60, 40, 50))      # hair
    p.rect(12.8 * k, 9.5 * k, 14 * k, 10.7 * k, INK); p.rect(16 * k, 9.5 * k, 17.2 * k, 10.7 * k, INK)
    p.line([(20 * k, 15 * k), (24 * k, 10 * k)], 1, (230, 220, 160))  # wand
    p.ell(23 * k, 8 * k, 26 * k, 11 * k, (255, 240, 170))
    return p.finish()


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


if __name__ == '__main__':
    sheet([monkey(i) for i in range(4)], 'N2.png')
    sheet([aunty(i) for i in range(2)], 'N4.png')
    sheet([warrior(i) for i in range(2)], 'M3.png')
    sheet([fairy(i, 30, (226, 120, 170), (250, 200, 230), (255, 120, 190)) for i in range(2)], 'M4.png')
    sheet([fairy(i, 32, (80, 190, 176), (200, 245, 236), (120, 255, 220)) for i in range(2)], 'W5.png')
    fists().save(OUT + 'W0.png'); gloves().save(OUT + 'W1.png'); belt().save(OUT + 'W2.png')
    sabal().save(OUT + 'W3.png'); hammer(32).save(OUT + 'W6.png'); hammer(24).save(OUT + 'M5.png')
    print('sprites written')
