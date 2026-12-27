"""Основа людей: данные MakeHuman (CC0). Читает базовую сетку и её изменяемые черты, без кода MakeHuman."""
import ctypes, functools, gzip, os
import numpy as np
SRC = os.environ.get('MH', '/tmp/k/mh/makehuman-master/makehuman/data')
PF = os.environ.get('MPFB', '/tmp/k/mp/mpfb2-master/src/mpfb/data')


def obj(f):
    v, vt, fv, ft, fg, g = [], [], [], [], [], ''
    for l in open(f):
        s = l.split()
        if not s: continue
        if s[0] == 'v': v.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': vt.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1]
        elif s[0] == 'f':
            q = [x.split('/') for x in s[1:]]
            fv.append([int(x[0]) - 1 for x in q]); ft.append([int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in q]); fg.append(g)
    return np.array(v), np.array(vt), fv, ft, np.array(fg)


@functools.lru_cache(None)
def target(n):
    """Сдвиги точек для одной черты: номера и векторы (дециметры)."""
    for p in (f'{SRC}/targets/{n}.target', f'{PF}/targets/{n}.target.gz'):
        if os.path.exists(p):
            t = (gzip.open(p, 'rt') if p.endswith('gz') else open(p)).read()
            a = np.array([[float(x) for x in l.split()] for l in t.splitlines() if l and l[0] != '#' and len(l.split()) == 4])
            a = a.reshape(-1, 4)
            return a[:, 0].astype(int), a[:, 1:]
    raise FileNotFoundError(n)


def add(V, n, k):
    if abs(k) < 1e-6: return
    i, d = target(n)
    V[i] += d * k


def tri(fv): return np.array([t for q in fv for t in (([q[0], q[1], q[2]], [q[0], q[2], q[3]]) if len(q) == 4 else ([q[0], q[1], q[2]],))])


def normals(V, I):
    n = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, I[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


L = ctypes.CDLL('/tmp/k/rast.so')


def rast(P, I, W, H):
    P = np.ascontiguousarray(P, 'f4'); I = np.ascontiguousarray(I, 'i4')
    Z = np.full(W * H, -1e9, 'f4'); T = np.full(W * H, -1, 'i4'); B = np.zeros((W * H, 3), 'f4')
    q = lambda a, t: a.ctypes.data_as(ctypes.POINTER(t))
    L.rast(q(P, ctypes.c_float), q(I, ctypes.c_int), len(I), W, H, q(Z, ctypes.c_float), q(T, ctypes.c_int), q(B, ctypes.c_float), None)
    return Z.reshape(H, W), T.reshape(H, W), B.reshape(H, W, 3)


def view(V, I, yaw, c, s, W, H, N=None):
    """Снимок формы: вид сбоку на угол yaw, c центр, s точек на единицу длины."""
    a, b = np.cos(yaw), np.sin(yaw); X = V - c
    R = np.stack([X[:, 0] * a + X[:, 2] * b, X[:, 1], -X[:, 0] * b + X[:, 2] * a], 1)
    P = np.stack([R[:, 0] * s + W / 2, H / 2 - R[:, 1] * s, R[:, 2]], 1)
    Z, T, B = rast(P, I, W, H); M = T >= 0
    N = normals(V, I) if N is None else N
    N = np.stack([N[:, 0] * a + N[:, 2] * b, N[:, 1], -N[:, 0] * b + N[:, 2] * a], 1)
    n = (N[I[T]] * B[..., None]).sum(2); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    return M, T, B, n


V0, VT, FV, FT, FG = obj(SRC + '/3dobjs/base.obj')
BODY = [i for i, g in enumerate(FG) if g == 'body']
IB = tri([FV[i] for i in BODY])


def person(eth=(1, 0, 0), old=0., mus=.7, wt=.45, ex={}, sex='male'):
    """eth: доли европейца, африканца, азиата; old 0–1; mus, wt 0–1; ex: черта → сила."""
    X = V0.copy()
    for e, k in zip(('caucasian', 'african', 'asian'), eth):
        add(X, f'macrodetails/{e}-{sex}-young', k * (1 - old)); add(X, f'macrodetails/{e}-{sex}-old', k * old)
    w = wt * 2 - 1; h = max(0, mus * 2 - 1)
    for a, ka in (('young', 1 - old), ('old', old)):
        for m, km in (('averagemuscle', 1 - h), ('maxmuscle', h)):
            for n, kw in (('averageweight', 1 - abs(w)), ('maxweight', max(0, w)), ('minweight', max(0, -w))):
                add(X, f'macrodetails/universal-{sex}-{a}-{m}-{n}', ka * km * kw)
    for n, k in ex.items(): add(X, n, k)
    return X


def sheet(L, f, yaws=(0, -.7, -1.57), cols=2, s=170, W=420, H=520, dy=1.35):
    from PIL import Image
    out = []
    for X in L:
        h = X[:13380]; c = np.array([0, h[:, 1].max() - dy, h[h[:, 1] > h[:, 1].max() - 2][:, 2].mean()]); row = []
        for y in yaws:
            M, T, B, n = view(h, IB, y, c, s, W, H)
            q = .22 + .6 * np.clip(n @ np.array([.45, .5, .74]), 0, 1) + .2 * np.clip(n @ np.array([-.9, .2, .1]), 0, 1); row.append((np.where(M, q, .1) * 255).astype('u1'))
        out.append(np.hstack(row))
    while len(out) % cols: out.append(out[0] * 0)
    Image.fromarray(np.vstack([np.hstack(out[i:i + cols]) for i in range(0, len(out), cols)])).save(f, quality=90)
