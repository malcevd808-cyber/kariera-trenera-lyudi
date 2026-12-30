"""Собирает game/img/lyudi/golovy.bin: общая сетка, 28 лиц, черты, движения лица, точки роста волос, упрощённые наборы."""
import json, struct, sys
from osnova import *
from lica import L, C, face
sys.path.insert(0, '/tmp/k')
from glb import bind
OUT = sys.argv[1] if len(sys.argv) > 1 else '../../game/img/lyudi/golovy.bin'
rs = np.random.default_rng(3)
H, D, off = {}, [], 0


def put_(k, a, **o):
    global off
    a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4)
    H[k] = [off, int(a.size), str(a.dtype)]; D.append(b); off += len(b)


ORG = np.array([0, 165., 2.])
pv = np.empty(n, 'U5')
for t, p in zip(I, tpart): pv[t] = p
order = {'skin': 0, 'sock': 0, 'eye': 1, 'mouth': 2, 'tong': 2, 'teeth': 3}
kind = np.array([order[p] for p in pv])
o = np.argsort(np.array([{'skin': 0, 'sock': 1, 'mouth': 2, 'tong': 3, 'teeth': 4, 'eye': 5}[p] for p in tpart]), kind='stable'); I = I[o]; tpart = tpart[o]
weld = {}; g = np.array([weld.setdefault(int(v), len(weld)) for v in SRCV]); NW = len(weld)
put_('ix', I.astype('<u2')); put_('uv', (UV * 65535).round().astype('<u2')); put_('g', g.astype('<u2'))
put_('c', np.stack([th * 8000, ph * 8000], 1).round().astype('<i2')); put_('k', kind.astype('u1'))
H['part'] = {p: [int(np.where(tpart == p)[0][0] * 3), int((tpart == p).sum() * 3)] for p in ('skin', 'sock', 'mouth', 'tong', 'teeth', 'eye')}
# ---------- веса костей: с прежней головы, кости лица собраны в голову ----------
b, nm = bind('P_Sports_Male_02'); X, _, _, J, w = b['head']; hd, nk, sp = (nm.index('Bip01_' + x) for x in ('Head', 'Neck', 'Spine2'))
W3 = np.stack([(w * ~((J == nk) | (J == sp))).sum(1), (w * (J == nk)).sum(1), (w * (J == sp)).sum(1)], 1)
d2 = ((M[:, None] - X[None]) ** 2).sum(2); q = np.argsort(d2, 1)[:, :10]; ww = 1 / (np.take_along_axis(d2, q, 1) + .6); wt = (W3[q] * ww[..., None]).sum(1) / ww.sum(1)[:, None]
wt[M[:, 1] > 162] = (1, 0, 0); wt[np.isin(pv, ['eye', 'mouth', 'tong', 'teeth', 'sock'])] = (1, 0, 0)
wt /= wt.sum(1, keepdims=True); put_('w', (wt * 255).round().astype('u1'))
# ---------- лица ----------
F = {k: full(cm(face(k)))[0][SRCV] for k in L}
# рост у лиц разный: глаза ставим на одну высоту, а низ шеи у всех общий, он уходит в ворот
ye = kind == 1; e0 = M[ye].mean(0); nk0 = np.clip((M[:, 1] - 150) / 7, 0, 1)[:, None]; nk0 = nk0 * nk0 * (3 - 2 * nk0)
for k in F: d = e0 - F[k][ye].mean(0); d[0] = 0; F[k] = (F[k] + d) * nk0 + M * (1 - nk0)
F['*'] = M
P = np.stack(list(F.values()))
# у общей модели темя плоское и углами: поднимаем середину и сужаем верх, как у живого черепа
hy = P[..., 1] - ORG[1]; ds = np.clip((hy - 7) / 7, 0, 1); ds = ds * ds * (3 - 2 * ds)
P[..., 1] += .45 * ds * np.exp(-(P[..., 0] / 4.2) ** 2); P[..., 0] *= 1 - .035 * ds
H['faces'] = list(F); H['skins'] = {k: L[k][6] for k in L}; H['fs'] = 400
put_('p', ((P - ORG) * 400).round().astype('<i2')); H['org'] = ORG.tolist()
# ---------- черты и движения: только сдвинутые точки ----------
def sparse(k, d):
    d = fulld(d * 10)[SRCV]; i = np.where(np.abs(d).max(1) > .004)[0]; put_(k + '.i', i.astype('<u2')); put_(k + '.d', (d[i] * 8000).clip(-32767, 32767).round().astype('<i2')); return np.abs(d).max()


zero = lambda: np.zeros_like(V0)
SL = dict(jw=dict(jw=.8, jb=.7), ch=dict(ch=.75, chh=.3), ck=dict(ck=.95, ci=-.3), nl=dict(nl=.55, nd=.25), nw=dict(nw=.6, nn=.35, nt=.25), lp=dict(ul=.6, ll=.6, uh=.2),
          es=dict(es=.6, eh=.35), ed=dict(ed=.5, by=.35, br=.3), fh=dict(fh=.55), er=dict(er=.6, ew=.35), nk=dict(nk=.8, kz=.4),
          # перекосы и мелкие отличия: их крутит номер игрока, а не владелец
          x1=dict(nh=.6, np=-.2), x2=dict(nc=.7), x3=dict(mw=.45), x4=dict(ec=.5), x5=dict(eo=.45), x6=dict(ef=.6), x7=dict(chh=.55), x8=dict(cv=.5), x9=dict(my=.5))
H['sl'] = list(SL)
for k, f in SL.items():
    for s, t in ((1, 'p'), (-1, 'm')):
        d = zero(); feats_ = {a: v * s for a, v in f.items() if C[a][0 if v * s > 0 else 1]}
        from lica import feats
        feats(d, feats_); print(k + t, round(sparse(k + t, d), 2), end=' ')
# тонкие черты по одной: ими обликом управляет таблица игроков (поле e)
from lica import feats
H['fe'] = list(C); print()
for k in C:
    for s, t in ((1, 'p'), (-1, 'm')):
        if C[k][0 if s > 0 else 1]: d = zero(); feats(d, {k: s}); print(k + t, round(sparse(f'e.{k}{t}', d), 2), end=' ')
print()
AS = {'a1': [('nose-1-l', .8), ('mouth-1-r', .5)], 'a2': [('jaw-1-l', .8), ('cheek-1-r', .5)], 'a3': [('brown-1-l', .8), ('eye-1-r', .5)], 'a4': [('nose-3-r', .7), ('ear-2-l', .7)]}
H['as'] = list(AS)
for k, f in AS.items():
    for t in 'pm':
        d = zero()
        for a, v in f: add(d, 'asym/asym-' + (a if t == 'p' else a[:-1] + {'l': 'r', 'r': 'l'}[a[-1]]), v)
        sparse(k + t, d)
UN = dict(close=['eye-{s}-closure'], wide=['eye-{s}-opened-up'], slit=['eye-{s}-slit'], bdown=['eyebrows-{s}-down'], bin=['eyebrows-{s}-inner-up'], bup=['eyebrows-{s}-up'], bout=['eyebrows-{s}-extern-up'],
          comp=['mouth-compression'], pull=['mouth-corner-puller'], dep=['mouth-depression'], depr=['mouth-depression-retraction'], elev=['mouth-elevation'], ever=['mouth-eversion'], open=['mouth-open'], parl=['mouth-parling'],
          part=['mouth-part-later'], prot=['mouth-protusion'], purs=['mouth-pursing'], retr=['mouth-retraction'], upr=['mouth-upward-retraction'], plat=['neck-platysma'], ncomp=['nose-compression'], ndil=['nose-{s}-dilatation'], nel=['nose-{s}-elevation'])
H['un'] = list(UN); print()
for k, L_ in UN.items():
    d = zero()
    for a in L_:
        for s in (('left', 'right') if '{s}' in a else (' ',)):
            for e, ke in (('caucasian', .55), ('african', .3), ('asian', .15)): add(d, f'expression/units/{e}/' + a.replace('{s}', s), ke)
    print(k, round(sparse('u.' + k, d), 2), end=' ')
# ---------- края век для ресниц и влажной линии: от носа к виску ----------
sk, so = set(I[tpart == 'skin'].ravel()), set(I[tpart == 'sock'].ravel()); gs = {g[a] for a in so}
rimv = [a for a in sk if g[a] in gs]
for s, sg in (('l', 1), ('r', -1)):
    r = [a for a in rimv if M[a, 0] * sg > 0]; q = M[r]; c = q.mean(0); inn, out_ = r[int(np.argmin(q[:, 0] * sg))], r[int(np.argmax(q[:, 0] * sg))]
    ln = lambda x: M[inn, 1] + (M[out_, 1] - M[inn, 1]) * (x - M[inn, 0]) / (M[out_, 0] - M[inn, 0])
    up = sorted([a for a in r if M[a, 1] >= ln(M[a, 0]) - 1e-6], key=lambda a: M[a, 0] * sg); lo = sorted([a for a in r if M[a, 1] <= ln(M[a, 0]) + 1e-6], key=lambda a: M[a, 0] * sg)
    H['lid' + s] = [[int(a) for a in up], [int(a) for a in lo]]; print('веко', s, len(up), len(lo))
# ---------- точки роста: сначала редкие и ровные, дальше гуще ----------
T3 = M[I]; ar = np.linalg.norm(np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]), axis=1) / 2; cth, cph, cp = th[I].mean(1), ph[I].mean(1), T3.mean(1); skin = tpart == 'skin'
def roots(k, mask, N, NC):
    p = ar * mask; t = rs.choice(len(I), NC, p=p / p.sum()); a, b_ = rs.random(NC), rs.random(NC); f = a + b_ > 1; a[f], b_[f] = 1 - a[f], 1 - b_[f]
    X = T3[t, 0] * (1 - a - b_)[:, None] + T3[t, 1] * a[:, None] + T3[t, 2] * b_[:, None]; d = np.full(NC, 1e9); r = [0]
    for _ in range(N - 1): d = np.minimum(d, ((X - X[r[-1]]) ** 2).sum(1)); r.append(int(np.argmax(d)))
    put_(k + '.t', t[r].astype('<u2')); put_(k + '.b', np.stack([a[r], b_[r]], 1).__mul__(255).round().astype('u1')); print(k, 'шаг', round(float(np.sqrt(d.max())), 2), 'см')
ear = np.zeros(nv0)
for s in 'lr':
    for t in ('wing-incr', 'wing-decr', 'flap-incr', 'flap-decr'): i, d = target(f'ears/{s}-ear-{t}'); q = np.linalg.norm(d, axis=1); ear[i] = np.maximum(ear[i], q / q.max())
ear = np.r_[ear, np.zeros(len(eyev))][SRCV]; ev = M[ear > .28]
# близость уха: 1 на раковине, 0 дальше сантиметра. Волосы держатся от него в четырёх миллиметрах
near = np.clip(1 - np.sqrt(((M[:, None] - ev[None]) ** 2).sum(2)).min(1) / 1., 0, 1) * (kind == 0); put_('e', (near * 255).round().astype('u1'))
inear = ear[I].mean(1) > .28
scalp = skin & ~inear & ((cph > -.02) | ((cth > .85) & (cph > -.62)) | ((cth > 1.5) & (cph > -1.12)))
jaw = skin & ~inear & (cth < 1.75) & (cph < -.18) & (cp[:, 1] > 154.5) & (cph > -1.36)
roots('sr', scalp, 5200, 26000); roots('br', jaw, 2600, 13000)
# ---------- упрощение: точки остаются из общей сетки, поэтому годится любому лицу ----------
def simplify(tris, goals):
    """Стягивание рёбер по квадрикам. Точка листа уходит только в соседа на том же острове."""
    T_ = [list(map(int, t)) for t in tris]; alive = [True] * len(T_); at_ = {}
    for i, t in enumerate(T_):
        for v in t: at_.setdefault(v, set()).add(i)
    cp_ = {}
    for v in at_: cp_.setdefault(int(g[v]), set()).add(v)
    PW = {gg: M[next(iter(s))] for gg, s in cp_.items()}; QQ = {gg: np.zeros((4, 4)) for gg in cp_}
    imp = {gg: 1 + 5 * np.exp(-((PW[gg][0] - 0) / 4.5) ** 2) * (PW[gg][2] > 8) * (158 < PW[gg][1] < 172) for gg in cp_}
    ed = {}
    for t in T_:
        a, b_, c = (M[v] for v in t); N_ = np.cross(b_ - a, c - a); A = np.linalg.norm(N_)
        if A < 1e-12: continue
        N_ /= A; p = np.r_[N_, -N_ @ a]; K = np.outer(p, p) * A
        for v in t: QQ[int(g[v])] += K
        for x, y in ((0, 1), (1, 2), (2, 0)): e = tuple(sorted((t[x], t[y]))); ed[e] = ed.get(e, 0) + 1
    for (a, b_), c in ed.items():       # швы листа и край сетки держим сильнее
        if c == 1:
            e = M[b_] - M[a]; l = np.linalg.norm(e); 
            if l < 1e-9: continue
            for ax in (np.array([0, 1., 0]), np.array([1., 0, 0])):
                N_ = np.cross(e / l, ax); q = np.linalg.norm(N_)
                if q > .1: N_ /= q; p = np.r_[N_, -N_ @ M[a]]; K = np.outer(p, p) * l * .25; QQ[int(g[a])] += K; QQ[int(g[b_])] += K
    def cost(u, v): p = np.r_[PW[v], 1]; return float(p @ (QQ[u] * imp[u] + QQ[v]) @ p) + 1e-6 * float(((PW[u] - PW[v]) ** 2).sum())
    nb = lambda u: {int(g[x]) for v in cp_[u] for i in at_[v] for x in T_[i]} - {u}
    hp = [(cost(u, v), u, v) for u in cp_ for v in nb(u)]; heapq.heapify(hp); left = len(T_); out = []; goals = list(goals); ver = {}
    while hp and goals:
        c, u, v = heapq.heappop(hp)
        if u not in cp_ or v not in cp_: continue
        c2 = cost(u, v)
        if c2 > c * 1.0001 + 1e-9: heapq.heappush(hp, (c2, u, v)); continue
        mp, ok = {}, True
        for a in cp_[u]:
            r = {x for i in at_[a] for x in T_[i] if int(g[x]) == v}
            if len(r) != 1: ok = False; break
            mp[a] = r.pop()
        if not ok or len(nb(u) & nb(v)) > 2: continue
        for a in cp_[u]:
            for i in at_[a]:
                t = T_[i]
                if mp[a] in t: continue
                q0 = np.cross(M[t[1]] - M[t[0]], M[t[2]] - M[t[0]]); t2 = [mp[a] if x == a else x for x in t]; q1 = np.cross(M[t2[1]] - M[t2[0]], M[t2[2]] - M[t2[0]])
                if q0 @ q1 < .25 * np.linalg.norm(q0) * np.linalg.norm(q1): ok = False; break
            if not ok: break
        if not ok: continue
        for a in list(cp_[u]):
            for i in list(at_[a]):
                t = T_[i]
                if mp[a] in t:
                    for x in t: at_[x].discard(i)
                    alive[i] = False; left -= 1
                else: t[t.index(a)] = mp[a]; at_[mp[a]].add(i)
            del at_[a]
        QQ[v] += QQ[u]; imp[v] = max(imp[v], imp[u] * .6); del cp_[u]
        for w_ in nb(v): heapq.heappush(hp, (cost(v, w_), v, w_)); heapq.heappush(hp, (cost(w_, v), w_, v))
        while goals and left <= goals[0]: out.append(np.array([t for t, a in zip(T_, alive) if a])); goals.pop(0)
    return out
ey = I[tpart == 'eye']; body = I[(tpart == 'skin')]
# глаза вдали: диск из 20 точек на радиусе края века
def eyelod(step, rings):
    r = []
    for b0 in (nv0, nv0 + 1 + (len(EA) - 1) * ES):
        idx = lambda k, j: b0 if k == 0 else b0 + 1 + (k - 1) * ES + (j * step) % ES
        for j in range(ES // step):
            r.append([idx(rings[0], j), idx(rings[0], j + 1), idx(0, 0)])
            for a, c in zip(rings, rings[1:]): r += [[idx(a, j), idx(c, j), idx(c, j + 1)], [idx(a, j), idx(c, j + 1), idx(a, j + 1)]]
    m = {int(s): i for i, s in enumerate(SRCV)}; return np.array([[m[x] for x in t] for t in r])
A = simplify(body, [2100, 560, 140]); print('упрощение', [len(a) for a in A])
A[0] = np.vstack([A[0], eyelod(2, [4, 7, 9])]); A[1] = np.vstack([A[1], eyelod(5, [6, 8])])
used = sorted(set(A[0].ravel()) | set(A[1].ravel()) | set(A[2].ravel())); m = {v: i for i, v in enumerate(used)}
put_('lv', np.array(used, '<u2'))
for i, a in enumerate(A): put_(f'l{i}', np.vectorize(m.get)(a).astype('<u2'))
print('точек вблизи', len(used), [len(a) for a in A])
from glb import G, world
_g = G('P_Sports_Male_02'); _w = world(_g); _n = [x.get('name') for x in _g.j['nodes']]; H['hb'] = [round(float(x), 7) for x in np.linalg.inv(_w[_n.index('Bip01_Head')])[:3].ravel()]
H['n'] = n; H['nw'] = NW
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-(4 + len(h)) % 4)
open(OUT, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(D)); print(OUT, (off + len(h)) // 1024, 'КБ')
