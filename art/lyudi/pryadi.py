"""Лист прядей game/img/lyudi/pr.webp: 8 полос по 128×512, корень сверху. R яркость волоска, G плотность, B сдвиг блика.
0–2 густые прямые, 3 средняя, 4 редкая, 5 отдельные волоски, 6 волнистая прядь, 7 тугие завитки (повторяется по высоте)."""
import sys
import numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else '../../game/img/lyudi/'
rs = np.random.default_rng(11); S = 3; W, H = 128, 512
R, G, B = (np.zeros((H, W * 8)) for _ in range(3))


def strands(n, w0, spread, taper, wave=0., clump=0., ends=.35):
    """Рисует n волосков один за другим: верхние перекрывают нижние."""
    v = Image.new('L', (W * S, H * S), 0); a = Image.new('L', (W * S, H * S), 0); b = Image.new('L', (W * S, H * S), 128); dv, da, db = map(ImageDraw.Draw, (v, a, b))
    ph = rs.random() * 6.28
    for i in range(n):
        x0 = W / 2 + (rs.random() - .5) * W * spread; e = 1 - ends * rs.random() ** 1.5 - .25 * abs(x0 / W - .5) * 2
        x1 = W / 2 + (x0 - W / 2) * (1 - taper) + rs.normal() * 5; bend = rs.normal() * 5; br = int(np.clip(70 + 110 * (i / n) + rs.normal() * 34, 25, 255)); sh = int(np.clip(128 + rs.normal() * 45, 0, 255)); p = []
        for k in range(25):
            t = k / 24; x = x0 + (x1 - x0) * t ** 1.4 + bend * np.sin(t * np.pi) + wave * np.sin(t * 9.4 + ph + x0 * .012) * min(1, t * 3)
            p.append((x * S, t * e * H * S))
        for k in range(24):
            w = max(1, int(round(S * w0 * (1 - .72 * (k / 24) ** 2)))); s = [p[k], p[k + 1]]; dv.line(s, fill=br, width=w); da.line(s, fill=255, width=w); db.line(s, fill=sh, width=w)
    f = lambda im: np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.
    return f(v), f(a), f(b)


def curls(n):
    """Клубок завитков без швов по высоте."""
    v = Image.new('L', (W * S, H * S), 0); a = Image.new('L', (W * S, H * S), 0); b = Image.new('L', (W * S, H * S), 128); dv, da, db = map(ImageDraw.Draw, (v, a, b))
    for i in range(n):
        cx, cy, r = W * S * (.12 + .76 * rs.random()), H * S * rs.random(), S * (7 + rs.random() * 9); br = int(np.clip(55 + 135 * i / n + rs.normal() * 26, 20, 255)); a0 = rs.random() * 360; l = 200 + rs.random() * 260; w = max(1, int(S * (1.1 + rs.random() * .9)))
        for dy in (-H * S, 0, H * S):
            for q in range(2):
                r2 = r * (1 - .3 * q); bx = [cx - r2, cy + dy - r2 * .85, cx + r2, cy + dy + r2 * .85]
                dv.arc(bx, a0 + q * 40, a0 + l, fill=br - q * 18, width=w); da.arc(bx, a0 + q * 40, a0 + l, fill=255, width=w); db.arc(bx, a0, a0 + l, fill=int(rs.random() * 255), width=w)
    f = lambda im: np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.
    return f(v), f(a), f(b)


L = [strands(260, 1.5, .93, .12), strands(230, 1.6, .92, .22), strands(240, 1.4, .94, .05, ends=.55), strands(120, 1.4, .90, .25, ends=.5), strands(56, 1.3, .92, .3, ends=.6), strands(16, 1.1, .9, .2, ends=.6), strands(200, 1.5, .80, .35, wave=9), curls(520)]
for i, (v, a, b) in enumerate(L):
    s = np.s_[:, i * W:(i + 1) * W]
    c = np.where(a > .02, v / np.maximum(a, .02), 0)
    # между волосками цвет продолжается, чтобы вдали край не темнел
    m = (a > .3); f = c.copy()
    for _ in range(12):
        q = sum(np.roll(m, d, x) for d in (1, -1) for x in (0, 1)); w = sum(np.roll(f * m, d, x) for d in (1, -1) for x in (0, 1)); e = ~m & (q > 0); f[e] = w[e] / q[e]; m = m | e
    R[s] = np.where(m, f, .4); G[s] = a; B[s] = b
Image.fromarray((np.clip(np.stack([R, G, B], 2), 0, 1) * 255).astype('u1')).save(OUT + 'pr.webp', quality=90, method=6)
im = Image.open(OUT + 'pr.webp'); print(im.size); im.split()[0].save('/tmp/k/pr0.png'); im.split()[1].save('/tmp/k/pr1.png')
