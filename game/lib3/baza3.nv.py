"""Предметы для базы из набора NVIDIA SimReady Assets (Hugging Face nvidia/simready-assets, CC BY 4.0, автора указывать).
Исходные файлы geometries.usd в проекте не лежат. Упрощает в десятки раз, материалы заменяет красками сцены и складывает
game/img/tk/nv.bin: длина заголовка, заголовок {предмет: {s: размер, m: {краска: [точки с, сколько, индексы с, сколько]}}}, Int16 точки, Uint16 индексы.
Запуск: python3 game/lib3/baza3.nv.py ПАПКА_С_USD   (нужны usd-core, scipy)"""
import json, os, struct, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from pxr import Usd, UsdGeom

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img/tk/nv.bin')
# предмет: файл, сколько треугольников оставить, поправки краски
L = {
    
    'chair': ('chair_hospital_a01', 2200, {}), 'aid': ('construction_firstAidPoint_trolley_a01', 1800, {'plastic__green': 'green'}),
    'sofa': ('sofa_visitor_a01', 2600, {'cotton_black': 'club'}),
    'boss': ('chair_office_fabric_manager_a01', 2600, {}), 'plant': ('decor_plant_pottedPachiraAquatica_a01', 5200, {}), 
}
RULE = [('leaf', 'leaf'), ('soil', 'dark'), ('dirt', 'dark'), ('ceramic', 'white'), ('plant', 'bark'), ('glass', 'glass'), ('leather', 'dark'), ('green', 'green'), ('yellow', 'grey'), ('blue', 'soft'), ('red', 'red'),
        ('white', 'white'), ('painted_gray', 'white'), ('painted_black', 'dark'), ('chrome', 'steel'), ('steel', 'steel'), ('alumin', 'steel'), ('metal', 'steel'), ('gray', 'grey'), ('black', 'dark'), ('fabric', 'soft'), ('rubber', 'dark'), ('plastic', 'grey')]


def paint(n, fix):
    for k, v in {**fix}.items():
        if k in n: return v
    return next((v for k, v in RULE if k in n), 'grey')


def load(f, fix):
    s = Usd.Stage.Open(f); k = UsdGeom.GetStageMetersPerUnit(s); G = {}
    for p in s.Traverse():
        if not p.IsA(UsdGeom.Mesh): continue
        m = UsdGeom.Mesh(p); c = m.GetFaceVertexCountsAttr().Get()
        if c is None: continue
        c = np.array(c); ix = np.array(m.GetFaceVertexIndicesAttr().Get()); X = np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(0)); V = np.array(m.GetPointsAttr().Get(), float); V = (np.c_[V, np.ones(len(V))] @ X)[:, :3] * k
        st = np.r_[0, np.cumsum(c)[:-1]]; tag = np.array([paint(p.GetName() + ' glass' if 'lass' in p.GetName() else 'plastic__gray', fix)] * len(c), dtype=object)
        for x in p.GetChildren():
            if x.IsA(UsdGeom.Subset) and x.GetName().startswith(('m_', 'opaque', 'trans', 'clear')):
                q = UsdGeom.Subset(x).GetIndicesAttr().Get()
                if q is not None: tag[np.array(q, int)] = paint(x.GetName(), fix)
        for t in set(tag):
            F = np.where(tag == t)[0]; T = []
            for n in set(c[F]):
                a = st[F[c[F] == n]]
                for j in range(1, n - 1): T.append(np.stack([ix[a], ix[a + j], ix[a + j + 1]], 1))
            G.setdefault(t, []).append((V, np.concatenate(T)))
    return G


def thin(V, F, n, big):
    # точки ближе 1,5 мм сливаются, мелкие отдельные куски (винты, пружины) выбрасываются: издали их не видно
    a = np.unique(F); u, inv = np.unique(np.round(V[a] / 1.5e-3).astype(int), axis=0, return_inverse=True); mp = np.zeros(len(V), int); mp[a] = inv.reshape(-1); F = mp[F]; V = u * 1.5e-3
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    if not len(F): return V, F
    e = np.concatenate([F[:, :2], F[:, 1:]]); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V),) * 2), directed=False)
    lo = np.full((l.max() + 1, 3), 9e9); hi = -lo; np.minimum.at(lo, l, V); np.maximum.at(hi, l, V); keep = np.linalg.norm(hi - lo, axis=1)[l[F[:, 0]]] > big
    if keep.any(): F = F[keep]
    a = np.unique(F); mp = np.zeros(len(V), int); mp[a] = np.arange(len(a)); V = V[a]; F = mp[F]
    if len(F) <= n: return V, F
    # точки одной клетки сливаются в одну среднюю. Размер клетки подбирается под нужное число треугольников
    lo, hi = 2e-3, .3
    for _ in range(14):
        g = (lo * hi) ** .5; u, i = np.unique(np.floor(V / g + .37).astype(int), axis=0, return_inverse=True); i = i.reshape(-1); f = i[F]
        f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; f = f[np.unique(np.sort(f, 1), axis=0, return_index=True)[1]] if len(f) else f
        if len(f) > n: lo = g
        else: hi = g; best = (u, i, f)
    u, i, f = best; v = np.zeros((len(u), 3)); np.add.at(v, i, V); return v / np.bincount(i)[:, None], f


H, P, I, np_, ni = {}, [], [], 0, 0
for k, (f, n, fix) in L.items():
    G = load(os.path.join(sys.argv[1], f + '.usd'), fix); G = {t: (np.concatenate([v for v, _ in q]), np.concatenate([t_ + o for (_, t_), o in zip(q, np.r_[0, np.cumsum([len(v) for v, _ in q])[:-1]])])) for t, q in G.items()}
    A = np.concatenate([v[np.unique(t)] for v, t in G.values()]); lo, hi = A.min(0), A.max(0); mid = (lo + hi) / 2; w = {t: len(q[1]) ** .6 for t, q in G.items()}; z = sum(w.values()); H[k] = {'s': [round(float(x), 3) for x in (hi - lo)[[0, 2, 1]]], 'm': {}}
    for t, (V, F) in G.items():
        big = float(np.linalg.norm(hi - lo)) * .045; m = max(60, int(n * w[t] / z)); v, f_ = thin(V, F, m, big)
        if not len(f_): continue
        v = np.stack([v[:, 0] - mid[0], v[:, 2] - lo[2], -(v[:, 1] - mid[1])], 1)  # вверх y
        H[k]['m'][t] = [np_, len(v), ni, len(f_) * 3]; P.append(np.round(v * 8000).astype(np.int16)); I.append(f_.astype(np.uint16)); np_ += len(v); ni += len(f_) * 3
    print(k, H[k]['s'], {t: x[3] // 3 for t, x in H[k]['m'].items()}, flush=True)
j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); p = np.concatenate(P).tobytes(); p += b'\0' * (-len(p) % 4)
open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + p + np.concatenate([x.reshape(-1) for x in I]).tobytes()); print(os.path.getsize(OUT) // 1024, 'КБ', ni // 3)
