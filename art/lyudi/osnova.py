"""Общая сетка новой головы: вырез из MakeHuman, глаза, зубы, язык, своя развёртка, веса костей, упрощённые наборы.
Место: сантиметры скелета игры (см. T0). Все люди используют одну сетку, отличаются только места точек."""
import heapq, sys, os
import numpy as np
from mh import *
sys.path.insert(0, '/tmp/k')
T0 = np.array([0, 86.436, -3.6435])
YC, ZC = 171.0, 1.2          # центр черепа для углов
CUT = 148.6


def cm(X): return X * 10 + T0


MEAN = cm(person((.55, .3, .15), 0, .7, .45))
grp = lambda g: [i for i, x in enumerate(FG) if x == g]

# ---------- какие грани берём ----------
def keep(i):
    p = MEAN[FV[i]]
    return p[:, 1].min() > CUT and np.abs(p[:, 0]).max() < 12.5


Q = [i for i in BODY if keep(i)]
SOCK = [i for i in Q if VT[FT[i][0]][0] < .16 and .35 < 1 - VT[FT[i][0]][1] < .46]
rim = set(v for i in Q if i not in set(SOCK) for v in FV[i])
for _ in range(2): rim |= {v for i in SOCK if any(a in rim for a in FV[i]) for v in FV[i]}
Q = [i for i in Q if i not in set(SOCK) or all(v in rim for v in FV[i])]
nv0 = len(MEAN)
# глазное яблоко: шапка сферы вокруг середины вспомогательного глаза
HE = {s: np.unique([v for i in grp(f'helper-{s}-eye') for v in FV[i]]) for s in 'lr'}
EA = [0, .16, .3, .42, .52, .66, .85, 1.1, 1.4, 1.75]  # угол от оси; радужка до 0.44
ES = 20
eyev, eyeq, eyeu = [], [], []
for s in 'lr':
    b = len(eyev)
    for k, a in enumerate(EA):
        for j in range(ES if k else 1):
            t = j / ES * 2 * np.pi
            eyev.append((s, np.sin(a) * np.cos(t), np.sin(a) * np.sin(t), np.cos(a)))
            r = np.sin(min(a, 1.45)) * .5
            eyeu.append((.5 + r * np.cos(t), .5 + r * np.sin(t)))
    at = lambda k, j: b if k == 0 else b + 1 + (k - 1) * ES + j % ES
    for j in range(ES): eyeq.append([at(1, j), at(1, j + 1), at(0, 0)])
    for k in range(1, len(EA) - 1):
        for j in range(ES): eyeq.append([at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)])


def full(X):
    """К точкам MakeHuman добавляет точки глаз."""
    E = []
    for s in 'lr':
        h = X[HE[s]]; c = (h.min(0) + h.max(0)) / 2; r = (h.max(0) - h.min(0)).mean() / 2
        E.append((c, r))
    e = np.array([E['lr'.index(s)][0] + E['lr'.index(s)][1] * np.array([x, y, z]) for s, x, y, z in eyev])
    return np.vstack([X, e]), E


def fulld(D):
    """То же для сдвигов: глаз двигается целиком."""
    e = np.array([(D[HE[s]].min(0) + D[HE[s]].max(0)) / 2 if np.abs(D[HE[s]]).max() > 1e-9 else np.zeros(3) for s in 'lr'])
    return np.vstack([D, e[['lr'.index(q[0]) for q in eyev]]])


# ---------- развёртка: прямоугольники нового листа, y вниз ----------
faces, uvs, part, ouv = [], [], [], []
def put(f, u, p, o=None): faces.append(f); uvs.append(u); part.append(p); ouv.append(u * 0 if o is None else o)


HI = lambda i: np.array([VT[a] for a in FT[i]])
for i in Q:
    u = HI(i); c = u.mean(0); x, y = u[:, 0], 1 - u[:, 1]
    if c[0] > .62 and .17 < 1 - c[1] < .858:      # голова, повёрнута на бок
        put(FV[i], np.stack([.004 + (.853 - y) / (.853 - .18) * .992, .004 + (x - .64) / (.994 - .64) * .70], 1), 'skin', u)
    elif c[0] > .74 and 1 - c[1] > .855:             # рот изнутри
        put(FV[i], np.stack([.80 + (x - .755) / .17 * .19, .72 + (y - .86) / .13 * .125], 1), 'mouth', u)
    elif c[0] < .16 and .35 < 1 - c[1] < .46:      # за веками
        put(FV[i], np.stack([.80 + (x - .01) / .145 * .1, .86 + (y - .365) / .09 * .05], 1), 'sock', u)
    else:                                        # шея и ключицы
        put(FV[i], np.stack([.005 + (x - .2) / .36 * .48, .72 + (y - .025) / .155 * .275], 1), 'skin', u)
# глаза: общий кружок для обоих
EY = (.50, .72, .28)
for k, f in enumerate(eyeq):
    o = np.array([eyeu[a] for a in f]); put([a + nv0 for a in f], np.stack([EY[0] + o[:, 0] * EY[2], EY[1] + (1 - o[:, 1]) * EY[2]], 1), 'eye')
# зубы и язык: своя простая развёртка
for g, y0 in (('helper-upper-teeth', .92), ('helper-lower-teeth', .955)):
    q = grp(g); vs = np.unique([v for i in q for v in FV[i]]); p = MEAN[vs]; lo, hi = p.min(0), p.max(0)
    for i in q:
        P = MEAN[FV[i]]; put(FV[i], np.stack([.80 + (P[:, 0] - lo[0]) / (hi[0] - lo[0]) * .19, y0 + (1 - (P[:, 1] - lo[1]) / (hi[1] - lo[1])) * .03], 1), 'teeth')
q = grp('helper-tongue'); vs = np.unique([v for i in q for v in FV[i]]); p = MEAN[vs]; lo, hi = p.min(0), p.max(0)
for i in q:
    P = MEAN[FV[i]]; put(FV[i], np.stack([.91 + (P[:, 0] - lo[0]) / (hi[0] - lo[0]) * .08, .86 + (P[:, 2] - lo[2]) / (hi[2] - lo[2]) * .05], 1), 'tong')

# ---------- точки листа: одна точка сетки может иметь несколько мест на листе ----------
key, SRCV, UV, OUV, tris, tpart = {}, [], [], [], [], []
for f, u, p, o in zip(faces, uvs, part, ouv):
    r = []
    for v, w, z in zip(f, u, o):
        k = (int(v), round(float(w[0]), 5), round(float(w[1]), 5))
        if k not in key: key[k] = len(SRCV); SRCV.append(int(v)); UV.append(w); OUV.append(z)
        r.append(key[k])
    for t in ([r[:3], [r[0], r[2], r[3]]] if len(r) == 4 else [r]): tris.append(t); tpart.append(p)
SRCV = np.array(SRCV); UV = np.array(UV); OUV = np.array(OUV); I = np.array(tris); tpart = np.array(tpart)
M = full(MEAN)[0][SRCV]
n = len(SRCV)
th = np.arctan2(np.abs(M[:, 0]), M[:, 2] - ZC); ph = np.arctan2(M[:, 1] - YC, np.hypot(M[:, 0], M[:, 2] - ZC))
if __name__ == '__main__':
    print('точек', n, 'треугольников', len(I), {p: int((tpart == p).sum()) for p in set(tpart)})
    print('граница глаз', [np.round(x[0], 2).tolist() + [round(x[1], 2)] for x in full(MEAN)[1]])
