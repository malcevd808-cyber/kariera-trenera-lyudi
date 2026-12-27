"""vs.webp: рисунок коротких волос по коже. Серый лист той же развёртки, что и кожа: каждая точка говорит, как высоко здесь стоит волос.
Нити вытянуты туда, куда растут волосы: на голове от макушки, на щеках вниз, усы в стороны. Им рисуются тень корней, щетина и слои ворса."""
import sys, os
from PIL import Image
from osnova import *
OUT = sys.argv[1] if len(sys.argv) > 1 else '../../game/img/lyudi/'
Z = 1024; rs = np.random.default_rng(11)
P = np.c_[UV * Z, np.zeros(n)]; _, T, B = rast(P, I, Z, Z); MK = T >= 0
at = lambda A: (A[I[T]] * B[..., None]).sum(2) if A.ndim == 2 else (A[I[T]] * B).sum(2)
SK = MK & np.isin(tpart[T], ['skin', 'sock'])
N = normals(M, I); kk = {}; g = np.array([kk.setdefault(int(v), len(kk)) for v in SRCV]); S = np.zeros((len(kk), 3)); np.add.at(S, g, N); N = (S / np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-9))[g]
P3, TH, PH, NN = at(M), at(th), at(ph), at(N)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
nz = lambda v: v / np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-9)


def pad(a, m, k=30):
    a = a.copy(); m = m.copy()
    for _ in range(k):
        S = np.zeros_like(a); W = np.zeros(m.shape)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            q = np.roll(m, (dy, dx), (0, 1)); S += np.roll(a, (dy, dx), (0, 1)) * (q[..., None] if a.ndim == 3 else q); W += q
        e = ~m & (W > 0); a[e] = S[e] / (W[e][:, None] if a.ndim == 3 else W[e]); m |= e
    return a


# куда растёт волос
x, y, z = P3[..., 0], P3[..., 1] - YC, P3[..., 2] - ZC
top, s = ss(.15, .75, PH), np.sign(x)
nat = nz(np.stack([x * .075 * 10 / 10, -.55 - .5 * (1 - top), (z + 2.2) * .055 * 1.6 + 1.2 * top], 2) * np.array([1.6, 1, 1]))
brd = nz(np.stack([s * .10, -1 + 0 * x, .30 + 0 * x], 2)); mus = nz(np.stack([s * .95, -.6 + 0 * x, 0 * x], 2))
wb = (ss(-.12, -.40, PH) * ss(1.45, 1.2, TH))[..., None]; wm = (ss(.36, .28, TH) * ss(-.76, -.70, PH) * ss(-.5, -.56, PH) * ss(.0, .03, TH))[..., None]
d = nat * (1 - wb) + brd * wb; d = nz(d * (1 - wm) + mus * wm); d = nz(d - NN * (d * NN).sum(2, keepdims=True))
# то же направление на листе, точек на сантиметр
def grad(a, ax):
    f = np.roll(a, -1, ax) - a; b = a - np.roll(a, 1, ax); mf = (SK & np.roll(SK, -1, ax))[..., None]; mb = (SK & np.roll(SK, 1, ax))[..., None]
    return (f * mf + b * mb) / np.maximum(mf * 1. + mb, 1)
a, b = grad(P3, 1), grad(P3, 0); aa, bb, ab = (a * a).sum(2), (b * b).sum(2), (a * b).sum(2); ad, bd = (a * d).sum(2), (b * d).sum(2); D = aa * bb - ab * ab; ok = SK & (D > 1e-9)
D = np.where(ok, D, 1); u = np.stack([(bb * ad - ab * bd) / D, (aa * bd - ab * ad) / D], 2); l = np.linalg.norm(u, axis=2, keepdims=True); u = u / np.maximum(l, 1e-6) * np.clip(l, 4, 60); u = pad(u * ok[..., None], ok)
print('точек на см', np.percentile(l[ok], [5, 50, 95]).round(1))


def bil(f, X, Y):
    X = np.clip(X, 0, Z - 1.001); Y = np.clip(Y, 0, Z - 1.001); i, j = X.astype(int), Y.astype(int); p, q = X - i, Y - j
    if f.ndim == 3: p, q = p[..., None], q[..., None]
    return (f[j, i] * (1 - p) + f[j, i + 1] * p) * (1 - q) + (f[j + 1, i] * (1 - p) + f[j + 1, i + 1] * p) * q


def lic(no, L, st=.035):
    """L: полудлина волоса в см, st: шаг"""
    yy, xx = np.mgrid[:Z, :Z].astype(float); acc = no.copy(); W = 1.
    for sg in (1, -1):
        X, Y = xx.copy(), yy.copy(); k = int(L / st)
        for i in range(1, k + 1):
            v = bil(u, X, Y); X += v[..., 0] * st * sg; Y += v[..., 1] * st * sg; w = .5 + .5 * np.cos(np.pi * i / (k + 1)); acc += bil(no, X, Y) * w; W += w
    return acc / W


def eq(v, m):
    q = np.sort(v[m]); return np.interp(v, q[::max(1, len(q) // 4000)], np.linspace(0, 1, len(q[::max(1, len(q) // 4000)])))


def blur(a, s):
    r = int(s * 3) + 1; k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    for ax in (0, 1): a = sum(np.roll(a, i - r, ax) * w for i, w in enumerate(k))
    return a


w1, w2 = rs.normal(size=(Z, Z)), blur(rs.normal(size=(Z, Z)), 1.5)
m = SK
sc = .55 * eq(lic(w1, .55), m) + .45 * eq(lic(w2, .8), m); be = .7 * eq(lic(w1, .2), m) + .3 * eq(lic(w2, .4), m)
wb = wb[..., 0]; v = eq(eq(sc, m) * (1 - wb) + eq(be, m) * wb, m); v = np.where(SK, v, 0); v = pad(v, SK, 10)
Image.fromarray((v * 255).round().astype('u1')).save(OUT + 'vs.webp', quality=88, method=6); print('vs.webp', os.path.getsize(OUT + 'vs.webp') // 1024, 'КБ')
