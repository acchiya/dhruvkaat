"""Make a game sprite from a photo / portrait of a friend, the same way Dhruv's sprite works:
cut the person out, make the head bigger so the face reads at game size, shrink to the sprite size.

  python3 art-src/make_photo_sprite.py <image> <CODE> [--w 96 --h 128 --head 1.9 --flip --rim]

writes assets/images/<CODE>.png (one frame, feet on the bottom edge) and art-src/<CODE>_preview.png (4x).
Needs: pip install "rembg[cpu]"  (background removal; downloads its model the first time)
"""
import argparse
import numpy as np
from PIL import Image


def cutout(path):
    from rembg import remove, new_session
    im = Image.open(path).convert('RGB')
    out = remove(im, session=new_session('isnet-general-use'))
    a = np.array(out)
    alpha = a[..., 3]
    alpha[alpha < 40] = 0                                   # drop faint ground smudges
    return Image.fromarray(a).crop(Image.fromarray(alpha).getbbox())


def neck_row(im):
    """The neck: narrowest row below the widest part of the head (searched in the top 30%)."""
    a = np.asarray(im)[..., 3] > 128
    h = a.shape[0]
    widths = np.array([(np.where(r)[0][-1] - np.where(r)[0][0]) if r.any() else 0 for r in a])
    widest = int(np.argmax(widths[:int(h * 0.15)]))
    seg = widths[widest:int(h * 0.3)]
    return widest + int(np.argmin(seg)) + 3


def big_head(im, scale):
    """Enlarge everything above the neck by `scale`, keeping it centred on the neck."""
    ny = neck_row(im)
    head, body = im.crop((0, 0, im.width, ny)), im.crop((0, ny, im.width, im.height))
    a = np.asarray(head)[..., 3] > 128
    xs = np.where(a[-8:].any(0))[0]                         # neck centre from the bottom rows of the head
    cx = (xs[0] + xs[-1]) / 2 if len(xs) else im.width / 2
    hb = head.resize((round(head.width * scale), round(head.height * scale)), Image.LANCZOS)
    W = max(im.width, hb.width) + 4
    out = Image.new('RGBA', (W, hb.height + body.height - 4), (0, 0, 0, 0))
    ox = round(W / 2 - im.width / 2)
    out.alpha_composite(body, (ox, hb.height - 4))
    out.alpha_composite(hb, (round(ox + cx - cx * scale), 0))
    return out.crop(out.getbbox())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('image'); ap.add_argument('code')
    ap.add_argument('--w', type=int, default=96); ap.add_argument('--h', type=int, default=128)
    ap.add_argument('--head', type=float, default=1.9); ap.add_argument('--flip', action='store_true'); ap.add_argument('--rim', action='store_true')
    a = ap.parse_args()
    im = big_head(cutout(a.image), a.head)
    if a.flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    s = min(a.w / im.width, a.h / im.height)
    small = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    frame = Image.new('RGBA', (a.w, a.h), (0, 0, 0, 0))
    frame.alpha_composite(small, ((a.w - small.width) // 2, a.h - small.height))
    if a.rim:                                               # soft light rim so dark outfits read on night levels
        al = np.asarray(frame)[..., 3] > 90
        from scipy import ndimage as nd
        ring = nd.binary_dilation(al, iterations=1) & ~al
        f = np.array(frame); f[ring] = (205, 198, 230, 170); frame = Image.fromarray(f)
    frame.save(f'assets/images/{a.code}.png')
    frame.resize((a.w * 4, a.h * 4), Image.NEAREST).save(f'art-src/{a.code}_preview.png')
    print(f'{a.code}: {small.width}x{small.height} in a {a.w}x{a.h} frame')


if __name__ == '__main__':
    main()
