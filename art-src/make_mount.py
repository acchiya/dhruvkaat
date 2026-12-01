"""Cut the AI-generated rideable-cat sheets (art-src/mount-src/*.webp, magenta background) into
game-ready strips for Meow's mount:  assets/images/M2_<anim>.png  (+ M2.png = run, as fallback).

- removes the magenta background (and its fringe)
- splits each sheet into frames, mirrors sheets that face right (game art faces LEFT)
- scales every sheet so the cat is the same size everywhere (scale relative to the roar sheet)
- lines frames up on one shared canvas: same bottom line, body centred
- prints the frame size and the saddle seat position for src/data.js (MOUNT)

Run:  python3 art-src/make_mount.py
"""
import json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC, OUT = 'art-src/mount-src/', 'assets/images/'
CAT_H = 118            # roar frame 1 (standing cat incl. tail) height in game pixels
SHEETS = {             # file: (relative scale vs roar, mirror?, frames to keep, anim name(s))
    'roar':   (1.00, False, [0, 1, 2]),
    'grow':   (0.89, False, [0, 1, 2, 3]),
    'defeat': (0.93, True,  [0, 1, 2]),
    'run':    (1.39, True,  [0, 1, 2, 4]),      # frame 3 was drawn smaller: skipped
    'hurt':   (0.55, False, [0]),
    'walk':   (1.16, False, [0, 1, 2, 3]),
    'idle':   (1.00, False, [0, 1, 2]),     # breathing + blink
}


def cut(name, mirror):
    a = np.asarray(Image.open(SRC + name + '.webp').convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r - g > 70) & (b - g > 70) & (np.abs(r - b) < 90)
    fringe = (r - g > 40) & (b - g > 40) & (np.abs(r - b) < 70)        # purple edge pixels
    fg = ~bg
    lab, n = nd.label(nd.binary_dilation(fg, iterations=3))
    objs, sz = nd.find_objects(lab), nd.sum(fg, lab, range(1, n + 1))
    frames = []
    for i in sorted([i for i in range(n) if sz[i] > 8000], key=lambda i: objs[i][1].start):
        ys, xs = objs[i]
        alpha = (fg[ys, xs] & (lab[ys, xs] == i + 1) & ~(fringe[ys, xs] & nd.binary_dilation(bg[ys, xs], iterations=2)))
        im = Image.fromarray(np.dstack([a[ys, xs], alpha * 255]).astype(np.uint8), 'RGBA')
        frames.append(im.transpose(Image.FLIP_LEFT_RIGHT) if mirror else im)
    return frames


def body_cx(im):
    """x of the body centre: middle of the lowest 40% of the sprite (tails stick up, so they don't count)."""
    a = np.asarray(im)[..., 3] > 0
    rows = a[int(a.shape[0] * 0.6):]
    xs = np.where(rows.any(0))[0]
    return (xs[0] + xs[-1]) / 2 if len(xs) else im.width / 2


def main():
    ref = cut('roar', False)[0]
    base = CAT_H / ref.height
    anims = {}
    for name, (rel, mirror, keep) in SHEETS.items():
        fr = cut(name, mirror)
        s = base * rel
        anims[name] = [f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS) for k, f in enumerate(fr) if k in keep]
    # shared canvas: body centre in the middle, feet on the bottom line
    half = max(max(body_cx(f), f.width - body_cx(f)) for fs in anims.values() for f in fs)
    W, H = int(np.ceil(half * 2)) + 2, max(f.height for fs in anims.values() for f in fs) + 1
    for name, fs in anims.items():
        strip = Image.new('RGBA', (W * len(fs), H), (0, 0, 0, 0))
        for k, f in enumerate(fs):
            strip.alpha_composite(f, (k * W + round(W / 2 - body_cx(f)), H - f.height))
        strip.save(OUT + f'M2_{name}.png')
    Image.open(OUT + 'M2_run.png').save(OUT + 'M2.png')
    # saddle seat: top of the saddle leather in the idle frame
    idle = np.asarray(Image.open(OUT + 'M2_idle.png')).astype(int)[:, :W]   # first frame only
    R, G, B, A = idle[..., 0], idle[..., 1], idle[..., 2], idle[..., 3]
    leather = (A > 200) & (R > 70) & (R < 170) & (G > 35) & (G < 110) & (B < 80) & (R > G + 15) & (G > B)
    lab, n = nd.label(leather)
    k = int(np.argmax(nd.sum(leather, lab, range(1, n + 1)))) + 1
    ys, xs = np.where(lab == k)
    seat = {'seatX': round(float(xs.mean()) - W / 2), 'seatY': int(H - ys.min())}
    print(json.dumps({'frame': [W, H], **seat, 'frames': {k: len(v) for k, v in anims.items()}}))


if __name__ == '__main__':
    main()
