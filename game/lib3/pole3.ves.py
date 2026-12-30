"""Вес тела для движений, поставленных позами: подкат, игра головой, падение, броски вратаря.
Берёт позы из game/img/pole3/mot.bin и считает по ним движение: суставы идут на пружинах и запаздывают друг за другом,
полёт идёт по закону падения, удар о землю толкает руки, ноги и голову, ничто не проходит сквозь траву, стопа не едет.
Готовые записи дописываются в game/img/pole3/moc.bin, вид прежний. Чужих файлов не нужно.
  python3 game/lib3/pole3.ves.py [имя …]"""
import json, os, struct, sys
import numpy as np

A0 = sys.argv[1:]
sys.argv = [sys.argv[0], 'ves']
import importlib.util

_s = importlib.util.spec_from_file_location('mocap', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pole3.mocap.py'))
M = importlib.util.module_from_spec(_s); _s.loader.exec_module(M)
q2m, m2q, fk, between, ss, PAR, OFF, WT, MIR = M.q2m, M.m2q, M.fk, M.between, M.ss, M.PAR, M.OFF, M.WT, M.MIR
G, HZ, FPS = 9.81, 120, 60
PEL, SP, SP1, SP2, NK, HD, LA, LF, LH, RA, RF, RH, LT, LC, LS, RT, RC, RS = 1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 19, 20, 21
# пружина сустава: частота, Гц, и затухание. Чем дальше от таза, тем мягче
SPR = {0: (7, .85), 1: (7, .85), 2: (6, .8), 3: (6, .8), 4: (5.5, .75), 5: (5, .7), 6: (4.5, .62), 7: (6, .8), 8: (4.2, .62), 9: (4, .58), 10: (3.6, .55),
       15: (5.5, .75), 16: (5, .66), 17: (4.5, .62), 18: (5, .7)}
for _a, _b in ((11, 7), (12, 8), (13, 9), (14, 10), (19, 15), (20, 16), (21, 17), (22, 18)): SPR[_a] = SPR[_b]
# толщина тела у сустава, м
RAD = {1: .115, 2: .11, 3: .115, 4: .12, 5: .07, 6: .1, 7: .1, 11: .1, 8: .075, 12: .075, 9: .045, 13: .045, 10: .035, 14: .035, 15: .1, 19: .1, 16: .062, 20: .062, 17: .07, 21: .07, 18: .02, 22: .02}
X, Y, Z = np.eye(3)


def aa(v):
    """поворот по вектору: ось, умноженная на угол"""
    v = np.asarray(v, float); a = np.linalg.norm(v)
    if a < 1e-9: return np.eye(3)
    x, y, z = v / a; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def lg(m):
    c = np.clip((np.trace(m) - 1) / 2, -1, 1); a = np.arccos(c)
    if a < 1e-6: return np.zeros(3)
    if a > np.pi - 1e-3:
        q = m2q(m)[0]; q = q if q[3] >= 0 else -q; return q[:3] / (np.linalg.norm(q[:3]) + 1e-12) * a
    return np.array([m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1]]) / (2 * np.sin(a)) * a


def curve(keys, t):
    """плавная кривая через точки (время, значение): без рывка скорости и без выбросов"""
    k = np.array(keys, float); x, y = k[:, 0], k[:, 1]; d = np.diff(y) / np.diff(x); m = np.zeros(len(x))
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: m[i] = 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])
    t = np.clip(t, x[0], x[-1]); i = np.clip(np.searchsorted(x, t, 'right') - 1, 0, len(x) - 2); h = x[i + 1] - x[i]; u = (t - x[i]) / h
    return (1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * h * m[i] + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * h * m[i + 1]


class Src:
    """прежняя запись, которую можно спросить в любой момент"""
    def __init__(s, k):
        s.c = M.HD['c'][k]; W, s.p = M.old(k); L = W.copy()
        for i in range(1, 23): L[:, i] = np.swapaxes(W[:, PAR[i]], -1, -2) @ W[:, i]
        s.q = m2q(L).reshape(-1, 23, 4); s.n = len(s.q)
        for i in range(1, s.n): s.q[i] *= np.where((s.q[i] * s.q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)

    def at(s, t):
        f = np.clip((t - s.c['t']) * s.c['f'], 0, s.n - 1.001); i = int(f); u = f - i; q = s.q[i] * (1 - u) + s.q[i + 1] * u
        return q2m(q / np.linalg.norm(q, axis=-1, keepdims=True)), s.p[i] * (1 - u) + s.p[i + 1] * u


def world(L):
    W = L.copy()
    for i in range(1, 23): W[i] = W[PAR[i]] @ L[i]
    return W


def local(W):
    L = W.copy()
    for i in range(1, 23): L[i] = W[PAR[i]].T @ W[i]
    return L


def swing(W, j, R):
    """поворот сустава j и всего, что на нём держится, в осях мира"""
    S = {j}
    for i in range(j, 23):
        if i in S or PAR[i] in S: S.add(i); W[i] = R @ W[i]


def ik(W, p, h, k, a, to):
    """конечность h-k-a дотягивается до точки, колено или локоть остаётся в своей плоскости"""
    N = fk(W[None], p[None])[0]; H, K, E = N[h], N[k], N[a]; l1, l2 = np.linalg.norm(K - H), np.linalg.norm(E - K); d = to - H; l = np.clip(np.linalg.norm(d), .08, (l1 + l2) * .998)
    d = d / (np.linalg.norm(d) + 1e-9); f = (K - H) - (K - H) @ d * d
    if np.linalg.norm(f) < 1e-5: return
    f /= np.linalg.norm(f); c = np.clip((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1); K2 = H + d * l1 * c + f * l1 * np.sqrt(1 - c * c); E2 = H + d * l
    end = W[a].copy(); R1 = between(K - H, K2 - H); swing(W, h, R1); swing(W, k, between(R1 @ (E - K), E2 - K2)); D = end @ W[a].T; swing(W, a, D)


def make(src, t0, t1, warp, lay=(), hit=(), fly=(), pos=(), pin=(), soft=1., slip=()):
    """warp: (новое время, время прежней записи). lay: (сустав, ось, кривая в градусах). hit: (время, сустав, ось×рад/с).
    fly: (отрыв, приземление). pos: (ось, кривая в метрах). pin: (с, по, стопа) стоит на месте"""
    S = Src(src); n = int(round((t1 - t0) * HZ)) + 1; T = t0 + np.arange(n) / HZ; dt = 1 / HZ; tw = np.array(warp, float)
    ow = lambda t: float(curve(tw, t)) if t <= tw[-1, 0] else tw[-1, 1]

    def goal(t):
        L, p = S.at(ow(t)); W = world(L); p = p.copy()
        for j, a, k in lay: swing(W, j, aa(np.asarray(a, float) * np.radians(float(curve(k, t)))))
        for a, k in pos: p[a] += float(curve(k, t))
        return local(W), p
    # пружины запаздывают на 2ζ/ω, поэтому каждая смотрит на столько же вперёд
    fr = {i: (2 * np.pi * SPR[i][0] * soft, SPR[i][1]) for i in SPR}; Q = np.zeros((n, 23, 3, 3)); P = np.zeros((n, 3)); L, p = goal(t0); w = np.zeros((23, 3)); v = np.zeros(3)
    GO = [goal(t) for t in T] + [goal(T[-1])]
    get = lambda i, e: GO[min(n, int(round(i + e * HZ)))]
    H = [(int(round((t - t0) * HZ)), j, np.asarray(a, float)) for t, j, a in hit]
    for i in range(n):
        Q[i], P[i] = L, p
        W = world(L)
        for k, j, a in H:
            if k == i: w[j] += (W[PAR[j]].T if PAR[j] >= 0 else np.eye(3)) @ a
        for j in range(23):
            om, ze = fr[j]; g = get(i, 2 * ze / om)[0][j]; e = lg(g @ L[j].T); w[j] += (om * om * e - 2 * ze * om * w[j]) * dt; L[j] = aa(w[j] * dt) @ L[j]
        om, ze = 2 * np.pi * 6, .8; g = get(i, 2 * ze / om)[1]; v += (om * om * (g - p) - 2 * ze * om * v) * dt; p = p + v * dt
        L = L.copy()
    for a, b in fly:
        i, k = int(round((a - t0) * HZ)), int(round((b - t0) * HZ)); u = (np.arange(i, k + 1) - i) / HZ; D = u[-1]; y0, y1 = P[i, 1], P[k, 1]; par = y0 + ((y1 - y0) / D + G * D / 2) * u - G / 2 * u * u
        m = np.minimum(ss(0, .05, u), 1 - ss(D - .04, D, u)); P[i:k + 1, 1] = P[i:k + 1, 1] * (1 - m) + par * m
    W = np.array([world(x) for x in Q]); ground(W, P)
    for a, b, foot in pin: hold(W, P, T, a, b, foot)
    ground(W, P, 0)
    return T, W, P


def ground(W, P, lift=1):
    n = len(P); N = fk(W, P)
    if lift:
        tr = [1, 2, 3, 4, 5, 6, 7, 11, 15, 19]; up = np.max([RAD[j] - N[:, j, 1] for j in tr], 0).clip(0); k = int(.035 * HZ); g = np.exp(-np.linspace(-2, 2, 2 * k + 1) ** 2); g /= g.sum()
        e = np.pad(up, k, 'edge'); mx = np.array([e[i:i + 2 * k + 1].max() for i in range(n)]); P[:, 1] += np.maximum(np.convolve(np.pad(mx, k, 'edge'), g, 'valid'), up)
    for i in range(n):
        for a, b, c in ((8, 9, 10), (12, 13, 14), (15, 16, 17), (19, 20, 21)):
            for h, k in ((a, b), (b, c)):
                N1 = fk(W[i:i + 1], P[i:i + 1])[0]; d = N1[k] - N1[h]; l = np.linalg.norm(d); y = RAD[k] - N1[h, 1]
                if d[1] < y - 1e-4 and y < l * .99:
                    f = d[[0, 2]]; r = np.sqrt(l * l - y * y); nr = np.linalg.norm(f); f = f / nr * r if nr > 1e-4 else np.array([0, r]); swing(W[i], h, between(d, np.array([f[0], y, f[1]])))
        # ладонь и носок ложатся на траву
        N1 = fk(W[i:i + 1], P[i:i + 1])[0]
        for h, k in ((17, 18), (21, 22)):
            d = N1[k] - N1[h]; l = np.linalg.norm(d); y = RAD[k] - N1[h, 1]
            if d[1] < y - 1e-4 and abs(y) < l * .99:
                f = d[[0, 2]]; r = np.sqrt(l * l - y * y); f = f / (np.linalg.norm(f) + 1e-9) * r; swing(W[i], h, between(d, np.array([f[0], y, f[1]])))


def hold(W, P, T, a, b, foot):
    h = 15 if foot == 'L' else 19; i, k = np.searchsorted(T, a), min(len(T), np.searchsorted(T, b) + 1); N = fk(W, P); at = np.median(N[i:k, h + 2], 0); e = .09
    for m in range(max(0, i - int(e * HZ)), min(len(T), k + int(e * HZ))):
        w = float(ss(a - e, a, T[m]) * (1 - ss(b, b + e, T[m]))); to = N[m, h + 2] * (1 - w) + np.array([at[0], max(.082, N[m, h + 2, 1] * .3 + .06), at[2]]) * w
        if w > .01: ik(W[m], P[m], h, h + 1, h + 2, to)


class Out:
    def __init__(s, T, W, P, x=None):
        st = HZ // FPS; s.T, s.W, s.p, s.t, s.fps = T[::st], W[::st], P[::st], T[0], FPS; i = np.abs(s.T).argmin(); N = fk(s.W, s.p)
        if x is not None: s.x = round(float(np.abs(N[i, [10, 14], 0]).mean()), 2); s.y = round(float(N[i, [10, 14], 1].mean()), 2)

    def mirror(s):
        F = np.diag([-1., 1, 1]); D = np.stack([s.W[:, i] @ WT[i].T for i in range(23)], 1); D = F @ D[:, MIR] @ F; o = object.__new__(Out); o.__dict__.update(s.__dict__)
        o.W = np.stack([D[:, i] @ WT[i] for i in range(23)], 1); o.p = s.p * [-1, 1, 1]; return o


def build():
    O = {}
    # ---------- подкат: разбег гасится бедром, нога выстреливает в мяч и пружинит, встаёт с хода ----------
    O['slide'] = Out(*make('slide', -.42, 1.3, [(-.42, -.42), (-.2, -.24), (-.06, -.06), (.02, .1), (.3, .42), (.46, .6), (.66, .8), (.9, 1.06), (1.12, 1.28), (1.3, 1.44)],
        lay=[(SP, X, [(-.42, 0), (-.25, -6), (-.05, 9), (.08, 14), (.3, 2), (.5, -8), (.8, -6), (1.1, 0)]),
             (SP2, Y, [(-.42, 0), (-.2, -14), (0, 16), (.2, 8), (.45, -10), (.8, 0)]), (HD, X, [(-.42, 0), (-.1, 12), (.1, 16), (.35, 6), (.7, 0)]),
             (RT, X, [(-.42, 0), (-.2, 14), (-.08, 6), (0, -9), (.06, -4), (.2, 5), (.45, 0)]), (RC, X, [(-.42, 0), (-.2, 38), (-.08, 14), (0, -6), (.1, 14), (.26, 30), (.5, 10), (.8, 0)]),
             (LT, Y, [(-.42, 0), (-.1, 0), (.1, 10), (.3, 6), (.6, 0)]), (RA, Z, [(-.42, 0), (-.15, -26), (.05, -40), (.25, -16), (.5, 0)]), (RF, X, [(-.42, 0), (-.1, -20), (.15, -34), (.4, 0)]),
             (LA, X, [(-.42, 0), (-.15, 10), (.1, -8), (.3, -16), (.5, 0)])],
        hit=[(-.08, SP2, -2.2 * X), (-.08, HD, -3 * X), (-.08, RA, 5 * Z), (.01, RC, -5 * X), (.01, RT, -2.5 * X)],
        pos=[(2, [(-.42, 0), (.3, 0), (.7, .1), (1, .16), (1.3, .16)]), (1, [(-.42, 0), (.05, 0), (.16, .015), (.3, 0), (1.3, 0)])],
        pin=[(.52, .98, 'R')]))
    # ---------- игра головой: присел, вылетел, прогнулся луком, ударил всем телом, приземлился в колени ----------
    O['head'] = Out(*make('head', -.55, .72, [(-.55, -.5), (-.38, -.4), (-.27, -.27), (0, 0), (.33, .3), (.44, .36), (.72, .52)],
        lay=[(SP, X, [(-.55, 0), (-.38, 8), (-.22, -8), (-.09, -20), (0, 12), (.1, 20), (.3, 6), (.42, 12), (.72, 0)]), (SP2, X, [(-.55, 0), (-.2, -6), (-.08, -14), (.01, 12), (.14, 14), (.4, 4), (.72, 0)]),
             (HD, X, [(-.55, 0), (-.1, -12), (.01, 16), (.12, 6), (.4, -6), (.72, 0)]), (LT, X, [(-.55, 0), (-.25, 4), (-.08, 24), (.04, -16), (.2, -14), (.34, 0), (.72, 0)]),
             (RT, X, [(-.55, 0), (-.25, 0), (-.08, 16), (.04, -26), (.2, -8), (.34, 0), (.72, 0)]), (LC, X, [(-.55, 0), (-.22, 6), (-.08, 46), (.06, 22), (.26, 0), (.72, 0)]), (RC, X, [(-.55, 0), (-.22, 0), (-.08, 58), (.06, 34), (.26, 4), (.72, 0)]),
             (LA, Z, [(-.55, 0), (-.1, 12), (.02, -8), (.2, 6), (.45, -10), (.72, 0)]), (RA, Z, [(-.55, 0), (-.1, -12), (.02, 8), (.2, -6), (.45, 10), (.72, 0)]), (LA, X, [(-.55, 0), (-.12, -18), (.03, 26), (.25, 0), (.72, 0)]), (RA, X, [(-.55, 0), (-.12, -10), (.03, 30), (.25, 0), (.72, 0)])],
        hit=[(.35, SP2, 3 * X), (.35, HD, 3.5 * X), (.35, LA, 3 * X), (.35, RA, 3 * X), (.35, LC, 3 * X), (.35, RC, 3 * X)], fly=[(-.29, .35)], pin=[(.4, .72, 'L'), (.42, .72, 'R')]))
    # ---------- падение: споткнулся, ладони, грудь, перекат на бок, упор, колено, встал ----------
    O['fall'] = Out(*make('fall', -.12, 2.45, [(-.12, -.12), (.1, .1), (.3, .3), (.42, .46), (.7, .9), (1.05, 1.08), (1.35, 1.36), (1.7, 1.66), (2.45, 2.44)],
        lay=[(0, Z, [(-.12, 0), (.2, 6), (.4, 0), (.62, -46), (.85, -72), (1.05, -58), (1.25, -14), (1.42, 0)]), (SP, X, [(-.12, 0), (.15, -10), (.36, -14), (.6, 6), (.9, 16), (1.2, -6), (1.5, 0)]),
             (HD, X, [(-.12, 0), (.2, -22), (.42, -14), (.7, 14), (1, 12), (1.3, -12), (1.6, 0)]), (RT, X, [(-.12, 0), (.1, 18), (.35, 22), (.6, -30), (.95, -52), (1.25, -10), (1.45, 0)]), (RC, X, [(-.12, 0), (.1, 40), (.32, 52), (.6, 46), (.95, 66), (1.25, 20), (1.45, 0)]),
             (LT, X, [(-.12, 0), (.1, -14), (.3, 8), (.6, -8), (.95, -20), (1.25, 0)]), (LC, X, [(-.12, 0), (.12, 24), (.4, 36), (.7, 14), (.95, 28), (1.25, 0)]),
             (LA, X, [(-.12, 0), (.12, -24), (.4, 14), (.7, 40), (1, 30), (1.3, 0)]), (RA, X, [(-.12, 0), (.12, 16), (.4, 12), (.7, 52), (1, 58), (1.3, 0)])],
        hit=[(.38, SP2, -3 * X), (.38, HD, 5 * X), (.38, LC, 6 * X), (.38, RC, 5 * X), (.4, LF, 3 * X), (.4, RF, 3 * X)],
        pos=[(2, [(-.12, 0), (.4, 0), (.8, .16), (2.45, .16)]), (0, [(-.12, 0), (.4, 0), (.85, .12), (1.3, .02), (2.45, 0)])], pin=[(1.62, 2.4, 'L'), (1.66, 2.4, 'R')]))
    # ---------- броски вратаря: толчок ближней ногой, полёт по дуге, предплечье, плечо, бедро, ноги догоняют ----------
    up = [(0, 0), (.3, 0)]

    def dive(name, t1, warp, fly, land, k):
        """land: время, когда бок касается травы"""
        L = land
        lay = [(SP, Z, [(-.42, 0), (-.25, -4), (0, -9 * k), (L - .05, 2), (L + .12, -7), (L + .45, 0)]), (0, Z, [(-.42, 0), (-.2, 0), (0, -7 * k), (max(.04, L - .06), 0), (L + .5, 0)]), (SP1, X, [(-.42, 0), (-.2, 8), (0, -12 * k), (L, -4), (L + .3, 8), (L + .7, 0)]),
               (LT, Z, [(-.42, 0), (-.18, 0), (0, 14 * k), (L - .03, 22), (L + .1, -4), (L + .3, 0)]), (LC, X, [(-.42, 0), (-.18, 6), (0, 40 * k), (L - .03, 26), (L + .14, 44), (L + .5, 24), (L + .8, 0)]),
               (RC, X, [(-.42, 0), (-.18, 0), (.02, 24 * k), (L, 14), (L + .16, 34), (L + .6, 0)]), (LT, X, [(-.42, 0), (0, -14 * k), (L, -10), (L + .2, -30), (L + .6, 0)]),
               (LA, X, [(-.42, 0), (-.1, 0), (L + .02, 0), (L + .25, 14), (L + .7, 0)]), (HD, Z, [(-.42, 0), (0, -6), (L, 14), (L + .12, -4), (L + .5, 0)]),
               (0, Z, [(-.42, 0), (L - .05, 0), (L + .08, 7), (L + .28, -3), (L + .5, 0)]), (0, X, [(-.42, 0), (L, 0), (L + .2, 16), (L + .5, 22), (L + .85, 0)])]
        hit = [(L, LT, -4 * Z), (L, LC, 5 * X), (L, RC, 4 * X), (L, HD, -4 * Z), (L + .02, LA, -4 * Z), (L + .03, LF, -4 * Z), (L, SP2, -2.5 * Z)]
        r = Out(*make(name, -.42, t1, warp, lay=lay, hit=hit, fly=fly, pos=[(0, [(-.42, 0), (L, 0), (L + .35, -.2 * k), (t1, -.2 * k)])], pin=[(-.42, -.2, 'R'), (t1 - .42, t1, 'L'), (t1 - .42, t1, 'R')]), x=1)
        O[name] = r
    dive('diveLo', 1.62, [(-.42, -.42), (-.1, -.1), (.12, .14), (.34, .5), (.62, .72), (1.1, 1.06), (1.62, 1.41)], [], .06, .7)
    dive('diveMid', 1.86, [(-.42, -.42), (-.2, -.2), (0, 0), (.3, .27), (.42, .4), (.62, .74), (.9, .95), (1.35, 1.27), (1.86, 1.61)], [(-.2, .4)], .4, 1)
    dive('diveHi', 1.95, [(-.42, -.42), (-.26, -.26), (0, 0), (.4, .3), (.5, .42), (.7, .78), (1, 1), (1.45, 1.32), (1.95, 1.64)], [(-.29, .5)], .5, 1.25)
    for k in ('slide', 'diveLo', 'diveMid', 'diveHi'): O[k + 'L'] = O[k].mirror()
    # второй вариант в другую сторону, выбирает Fig.vary
    for k in ('fall', 'head'): O[k + '2'] = O[k].mirror()
    return O


def pack(O):
    f = os.path.join(M.R, 'pole3/moc.bin'); b = open(f, 'rb').read(); n, pn = struct.unpack('<II', b[:8]); H = json.loads(b[8:8 + n]); P0 = np.frombuffer(b, np.float32, pn, 8 + n).reshape(-1, 3); Q0 = np.frombuffer(b[8 + n + pn * 4:], np.int16).reshape(-1, 23, 4)
    C, qs, ps, at = {}, [], [], 0
    for k, c in H['c'].items():
        if k in O: continue
        o, m = c['o']; qs.append(Q0[o:o + m]); ps.append(P0[o:o + m]); C[k] = {**c, 'o': [at, m]}; at += m
    for k, c in O.items():
        L = np.array([local(w) for w in c.W]); q = m2q(L).reshape(-1, 23, 4)
        for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
        qs.append(np.round(q * 32767).astype(np.int16)); ps.append(c.p.astype(np.float32)); C[k] = {'o': [at, len(q)], 't': round(float(c.t), 3), 'f': c.fps}; at += len(q)
        if hasattr(c, 'x'): C[k].update(x=c.x, y=c.y)
    p = np.concatenate(ps); j = json.dumps({'bones': M.BN, 'c': C}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(f, 'wb').write(struct.pack('<II', len(j), p.size) + j + p.tobytes() + np.concatenate(qs).tobytes())
    print(os.path.getsize(f) // 1024, 'КБ', {k: (len(c.p), getattr(c, 'x', None), getattr(c, 'y', None)) for k, c in O.items()})


if __name__ == '__main__': pack(build())
