"""Рисунки кожи для новой головы. Кожа: MakeHuman (CC0). Итог в game/img/lyudi:
k_*.webp   рисунок кожи без тона (среднее = GREY), r_*.webp рельеф, m.webp R просвет, G матовость, B затенение, z.webp R губы, G красные места, B где жирно,
por.webp   мелкий повторяющийся рельеф, br.webp шесть видов бровей, glaz.webp радужка (серая)."""
import sys, os
from PIL import Image, ImageFilter, ImageDraw
from osnova import *
SK = os.environ.get('SKINS', '/tmp/k/gh/hf/humanforge-HEAD/assets/human/skins/')
OUT = sys.argv[1] if len(sys.argv) > 1 else '../../game/img/lyudi/'
os.makedirs(OUT, exist_ok=True)
Z, GREY = 1024, .62
rs = np.random.default_rng(7)


def gauss(a, s):
    """Размытие по обеим осям без сторонних библиотек."""
    r = max(1, int(s * 3)); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)); k /= k.sum()
    f = lambda x: np.apply_along_axis(lambda v: np.convolve(np.pad(v, r, 'edge'), k, 'valid'), 0, x)
    if a.ndim == 3: return np.stack([gauss(a[..., i], s) for i in range(a.shape[2])], 2)
    n = a.shape[0]; F = np.fft.rfft(np.pad(a, ((r, r), (0, 0)), 'edge'), axis=0); K = np.fft.rfft(np.r_[k, np.zeros(n + 2 * r - len(k))])[:, None]
    a = np.fft.irfft(F * K, n + 2 * r, axis=0)[2 * r:2 * r + n]
    m = a.shape[1]; F = np.fft.rfft(np.pad(a, ((0, 0), (r, r)), 'edge'), axis=1); K = np.fft.rfft(np.r_[k, np.zeros(m + 2 * r - len(k))])[None]
    return np.fft.irfft(F * K, m + 2 * r, axis=1)[:, 2 * r:2 * r + m]


def lay(z=Z):
    """Для каждой точки листа: треугольник, веса, маска."""
    P = np.c_[UV * z, np.zeros(n)]; _, T, B = rast(P, I, z, z); return T, B, T >= 0


T, B, MK = lay()
at = lambda A: (A[I[T]] * B[..., None]).sum(2) if A.ndim == 2 else (A[I[T]] * B).sum(2)
PT = tpart[T]; SKIN = MK & ((PT == 'skin') | (PT == 'sock'))
TH, PH, P3 = at(th), at(ph), at(M)


def pad(a, m, k=24):
    """Края островов растягиваются наружу, чтобы вдали не было швов."""
    a = a.copy(); m = m.copy(); g = a.ndim == 3
    for _ in range(k):
        S = np.zeros_like(a); W = np.zeros(m.shape)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            q = np.roll(m, (dy, dx), (0, 1)); S += np.roll(a, (dy, dx), (0, 1)) * (q[..., None] if g else q); W += q
        e = ~m & (W > 0); a[e] = S[e] / (W[e][:, None] if g else W[e]); m |= e
    return a


def samp(im, u, v):
    h, w = im.shape[:2]; x = np.clip(u * w - .5, 0, w - 1.001); y = np.clip((1 - v) * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); f, g = (x - i)[..., None], (y - j)[..., None]
    return (im[j, i] * (1 - f) + im[j, i + 1] * f) * (1 - g) + (im[j + 1, i] * (1 - f) + im[j + 1, i + 1] * f) * g


ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
OU = at(OUV)
# где на MakeHuman нарисован бритый череп: выше линии волос и за ухом
hair = ss(.10, .30, PH + .10 * np.cos(TH * 2))
hair = np.maximum(hair, ss(1.42, 1.62, TH) * ss(-1.15, -.95, PH))
hair = np.maximum(hair, ss(.62, .84, TH) * ss(-.36, -.10, PH) * ss(1.9, 1.7, TH + 0 * PH)) * SKIN
hair_a = np.maximum(hair, ss(.50, .74, TH) * ss(-.62, -.34, PH)) * SKIN


def save(n, a, q=90, **k): Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype('u1')).save(OUT + n + '.webp', quality=q, method=6, **k)


KEYS = dict(y='young_caucasian_male', y2='young_caucasian_male2', m='middleage_caucasian_male', o='old_caucasian_male', a='young_african_male', am='old_african_male', s='young_asian_male',
            fy='young_caucasian_female', fm='middleage_caucasian_female', fa='young_african_female', fs='young_asian_female')
relief = {}
for k, f in KEYS.items():
    im = np.asarray(Image.open(SK + f + '_2k.webp').convert('RGB')).astype(float) / 255
    c = samp(im, OU[..., 0], OU[..., 1])
    face = SKIN & (TH < .75) & (PH > -.75) & (PH < .15) & (P3[..., 1] > 160)
    mean = np.median(c[face], 0)
    H_ = hair_a if k in ('a', 'am', 'fa') else hair
    # волосы черепа убираем: дальше от лица ровный тон лба и чуть пятен
    lo = np.median(c[SKIN & (TH < .5) & (PH > .02) & (PH < .16)], 0)
    ns = gauss(rs.normal(size=(Z, Z)), 14); ns = ns / ns.std() * .012 + gauss(rs.normal(size=(Z, Z)), 1.2) * .035
    c = c * (1 - H_[..., None]) + (lo * (1 + ns[..., None])) * H_[..., None]
    r = c / mean
    # свет, нарисованный на снимке, убираем наполовину: свет даёт сама сцена
    L = r @ np.array([.3, .59, .11]); w = np.where(SKIN, 1., 0.); b = gauss(L * w, 26) / np.maximum(gauss(w, 26), 1e-3)
    r = r / (1 + (np.clip(b, .55, 1.5)[..., None] - 1) * .55)
    if k in ('a', 'am', 'fa'):   # на тёмной коже цвет снимка пёстрый: оставляем светотень и треть цвета
        l = (r @ np.array([.3, .59, .11]))[..., None]; l = 1 + (l - 1) * .8; r = l * (1 + (r / np.maximum(l, .05) - 1) * .3)
    r = np.where(SKIN[..., None], np.clip(r, .3, 1.55), 1)
    # рот изнутри, зубы, язык рисуются тут же и тоном кожи не красятся
    sp = (PT == 'mouth') & MK; d = ss(5.5, 11, P3[..., 2]); r[sp] = (np.stack([.20 + .34 * d, .06 + .13 * d, .06 + .12 * d], 2) / GREY)[sp]
    tg = (PT == 'tong') & MK; r[tg] = (np.stack([.52 + 0 * d, .24 + 0 * d, .23 + 0 * d], 2) / GREY)[tg]
    te = (PT == 'teeth') & MK; x = np.abs(P3[..., 0]); per = .78; q = np.abs((x / per) % 1 - .5) * 2
    tooth = .80 - .30 * ss(.80, 1, q) - .22 * ss(1.4, 2.6, x); r[te] = (np.stack([tooth, tooth * .965, tooth * .88], 2) / GREY)[te]
    relief[k] = L
    save('k_' + k, pad(r * GREY, MK), 88)
    print(k, 'тон', (mean * 255).round(), 'разброс', r[face].std(0).round(3))

# ---------- просвет, матовость, затенение ----------
def reg(names, k=1.):
    w = np.zeros(nv0)
    for x in names: i, d = target(x); w[i] = np.maximum(w[i], np.linalg.norm(d, axis=1))
    w = w / w.max(); return np.clip(np.r_[w, np.zeros(len(eyev))][SRCV] * k, 0, 1)


ears = np.max([np.clip(reg([f'ears/{s}-ear-{t}' for s in 'lr']) * 3 - .5, 0, 1) for t in ('wing-incr', 'wing-decr', 'flap-incr', 'flap-decr')], 0)
nose = np.clip(reg(['nose/nose-scale-horiz-incr', 'nose/nose-nostrils-width-incr']) * 1.6 - .2, 0, 1)
lips = np.clip(reg(['mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr'], 1.8) - .25, 0, 1) / .75
lids = reg(['eyes/l-eye-height2-incr', 'eyes/r-eye-height2-incr'], 1.2)
# затенение: сколько неба видно из каждой точки
N = normals(M, I); 
# швы листа: у одинаковых точек одна нормаль
kk = {}; g = np.array([kk.setdefault(int(v), len(kk)) for v in SRCV]); S = np.zeros((len(kk), 3)); np.add.at(S, g, N); S /= np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-9); N = S[g]
ND = 220; k = np.arange(ND) + .5; pz = 1 - 2 * k / ND; pa = np.pi * (1 + 5 ** .5) * k; D = np.stack([np.sqrt(1 - pz ** 2) * np.cos(pa), pz, np.sqrt(1 - pz ** 2) * np.sin(pa)], 1)
vis, tot = np.zeros(n), np.zeros(n); W = 420; c0 = M.mean(0)
for d in D:
    r = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); r /= np.linalg.norm(r); u = np.cross(r, d); X = M - c0
    P = np.stack([X @ r * 10 + W / 2, X @ u * 10 + W / 2, X @ d], 1); H, _, _ = rast(P, I, W, W)
    nl = np.maximum(N @ d, 0); xi = np.clip(P[:, 0].astype(int), 0, W - 1); yi = np.clip(P[:, 1].astype(int), 0, W - 1)
    vis += nl * (H[yi, xi] < P[:, 2] + .35); tot += nl
ao = vis / np.maximum(tot, 1e-6); ao = np.r_[ao]
g2 = np.zeros(len(kk)); cn = np.zeros(len(kk)); np.add.at(g2, g, ao); np.add.at(cn, g, 1); ao = (g2 / cn)[g]
AO = np.clip(at(ao) * 1.12, 0, 1); AO = np.where(MK, AO, 1)
E, Nz, Lp, Ld = at(ears), at(nose), at(lips), at(lids)
thick = np.clip(.12 + .85 * E + .55 * Nz * ss(12.2, 13.6, P3[..., 2]) + .25 * Lp, 0, 1)
G = lambda x, y, a, b: np.exp(-((TH - x) / a) ** 2 - ((PH - y) / b) ** 2)
rough = .60 - .13 * G(0, .12, .5, .16) - .16 * Nz - .06 * G(.55, -.35, .2, .14) - .05 * G(0, -.98, .3, .1) + .05 * G(.95, -.55, .3, .3) - .20 * Lp - .07 * Ld + .10 * ss(1.1, 1.6, TH)
rough = np.where(PT == 'eye', .06, np.where((PT == 'mouth') | (PT == 'tong'), .32, np.where(PT == 'teeth', .22, rough)))
save('m', pad(np.stack([thick, rough, AO], 2) * MK[..., None], MK), 90)
red = np.clip(.75 * G(.62, -.42, .26, .15) + .9 * Nz * ss(12.0, 13.4, P3[..., 2]) + .55 * E + .35 * G(0, -.95, .25, .12) + .25 * Ld, 0, 1)
oil = np.clip(G(0, .15, .6, .2) + Nz, 0, 1)
save('z', pad(np.stack([Lp, red, oil], 2) * SKIN[..., None], SKIN), 90)

# ---------- рельеф: морщины и поры со снимка кожи, губы, веки ----------
def nm(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; v = np.stack([-gx, gy, np.ones_like(h)], 2); return v / np.linalg.norm(v, axis=2, keepdims=True) * .5 + .5


for k, src, a in (('y', 'y', 1.), ('o', 'o', 1.9), ('a', 'a', 1.6)):
    L = np.where(SKIN, relief[src], 1); hi = gauss(L, .8) - gauss(L, 9); hi = np.clip(hi, -.12, .12) * (1 - hair_a)
    lipl = np.sin(P3[..., 0] * 26 + np.sin(P3[..., 1] * 5) * .8) * .012 * Lp
    fw = np.zeros((Z, Z))
    if k == 'o':   # лоб и гусиные лапки
        for p0, w0 in ((.02, 1), (.12, .8), (.22, .6)): fw -= np.exp(-((PH - p0 - .012 * np.sin(TH * 9)) / .012) ** 2) * ss(.75, .3, TH) * .05 * w0
        for q in (-.16, -.21, -.26): fw -= np.exp(-((PH - q - (TH - .75) * (q + .21) * 3) / .008) ** 2) * ss(.70, .76, TH) * ss(.95, .82, TH) * .04
    h = (hi * a + lipl + gauss(fw, 1.2)) * SKIN
    v = nm(h, 5.5); v[~SKIN] = (.5, .5, 1); save('r_' + k, pad(v, SKIN, 8), 88)
# поры: повторяющаяся плитка
z = 256; pts = rs.random((900, 2)) * z; yy, xx = np.mgrid[:z, :z]; d1 = np.full((z, z), 1e9); d2 = d1.copy()
for px, py in pts:
    dx = np.abs(xx - px); dx = np.minimum(dx, z - dx); dy = np.abs(yy - py); dy = np.minimum(dy, z - dy); d = np.hypot(dx, dy * 1.15); s = d < d1; d2 = np.where(s, d1, np.minimum(d2, d)); d1 = np.where(s, d, d1)
h = np.minimum((d2 - d1) / 5, 1) * .5 - np.exp(-(d1 / 1.5) ** 2) * .55; save('por', nm(h, 1.1), 90)

# ---------- брови: полоса 512×128 на вид, слева нос, справа висок ----------
BR = [(.42, .30, .20, 1.), (.46, .20, .24, 1.25), (.40, .40, .17, .85), (.50, .10, .22, 1.1), (.44, .34, .27, 1.45), (.47, .22, .14, .7)]
S = 3; im = Image.new('L', (512 * S, 128 * 6 * S)); out = np.zeros((128 * 6, 512))
for j, (y0, arch, wd, den) in enumerate(BR):
    acc = np.zeros((128 * S, 512 * S))
    for pas in range(3):
        im = Image.new('L', (512 * S, 128 * S)); dr = ImageDraw.Draw(im)
        for i in range(int(420 * den)):
            t = rs.random() ** .9; q = rs.normal() * .42; q = np.clip(q, -1, 1)
            cy = y0 - arch * np.sin(min(t / .68, 1) * np.pi / 2) * (1 if t < .68 else 1 - ((t - .68) / .32) ** 1.6 * 1.25) + .10
            w = wd * (.55 + .45 * min(t / .18, 1)) * (1 - ss(.55, 1, np.array(t)) * .82)
            x = (.03 + t * .93) * 512 * S; y = (cy + .18 + q * w) * 128 * S
            an = -1.25 + 1.0 * min(t / .3, 1) + (0 if t < .3 else (t - .3) * 1.15) + q * -.35 + rs.normal() * .13; l = (22 + rs.random() * 20) * S * (1 - .45 * t)
            pts_ = [(x + np.cos(an + b * .5) * l * b, y + np.sin(an + b * .5) * l * b * .95) for b in np.linspace(0, 1, 6)]
            v = int(110 + rs.random() * 110)
            for a_, b_ in zip(range(5), range(1, 6)): dr.line([pts_[a_], pts_[b_]], fill=int(v * (1 - a_ * .15)), width=max(1, int(S * (1.5 - a_ * .25))))
        acc = 1 - (1 - acc) * (1 - np.asarray(im) / 255)
    a = np.asarray(Image.fromarray((acc * 255).astype('u1')).resize((512, 128), Image.LANCZOS)) / 255; out[j * 128:(j + 1) * 128] = np.clip(np.maximum(a, gauss(a, 5) * .75), 0, 1)
save('br', out, 90)
# ---------- радужка: серая, красится цветом глаз ----------
z = 256; yy, xx = np.mgrid[:z, :z]; x = (xx + .5) / z * 2 - 1; y = (yy + .5) / z * 2 - 1; r = np.hypot(x, y); a = np.arctan2(y, x)
fb = np.zeros((z, z))
for m in range(9, 90, 3): fb += np.sin(a * m + rs.random() * 6.28 + 2.5 * np.sin(r * 5 + rs.random() * 6)) * rs.random() / m ** .35
fb = fb / fb.std(); v = .62 + .10 * fb * ss(.25, .5, r) + .22 * np.exp(-((r - .48) / .10) ** 2) - .16 * ss(.6, .95, r); v = np.clip(v, .06, 1)
v = v * (1 - ss(.86, 1.0, r) * .8) * (1 - ss(.36, .31, r)); save('glaz', np.stack([v, ss(.36, .31, r), ss(1.0, .93, r)], 2), 92)
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(OUT + f) // 1024, 'КБ')
