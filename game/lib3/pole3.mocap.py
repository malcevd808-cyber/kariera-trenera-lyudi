"""Футбольные движения, записанные с человека. Набор Anderson Rohr «Mocap Pack 05 Soccer» (бесплатно, можно в играх, сами файлы
не раздавать). Исходные FBX в проекте не лежат. Два шага:
  python3 game/lib3/pole3.mocap.py fbx ПАПКА_Rokoko_Default moc.npz    (нужен bpy: повороты костей от Т-позы)
  python3 game/lib3/pole3.mocap.py bin moc.npz                         (складывает game/img/pole3/moc.bin, вид как у mot.bin)"""
import glob, json, os, struct, sys
import numpy as np

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
SB = ['Hips', 'Spine1', 'Spine2', 'Spine3', 'Spine4', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm',
      'RightForeArm', 'RightHand', 'LeftThigh', 'LeftShin', 'LeftFoot', 'LeftToe', 'RightThigh', 'RightShin', 'RightFoot', 'RightToe']
# наша кость: кость набора
MAP = [0, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]
MIR = [0, 1, 2, 3, 4, 5, 6, 11, 12, 13, 14, 7, 8, 9, 10, 19, 20, 21, 22, 15, 16, 17, 18]
PAR = [-1, 0, 1, 2, 3, 4, 5, 5, 7, 8, 9, 5, 11, 12, 13, 2, 15, 16, 17, 2, 19, 20, 21]


def fbx(d, out):
    import bpy
    C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); O = {}
    for p in sorted(glob.glob(os.path.join(d, '*.fbx'))):
        n = int(os.path.basename(p)[:2])
        if n in (4, 5, 6): continue  # жонглирование в матче не нужно
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=p)
        a = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; r = [int(x) for x in a.animation_data.action.frame_range]
        M0 = a.matrix_world.to_3x3().normalized(); R0 = [np.array((M0 @ a.data.bones[b].matrix_local.to_3x3()).normalized()) for b in SB]
        F = range(r[0], r[1] + 1); Q = np.zeros((len(F), 23, 3, 3)); P = np.zeros((len(F), 23, 3))
        for i, f in enumerate(F):
            bpy.context.scene.frame_set(f)
            for k, b in enumerate(SB):
                m = a.matrix_world @ a.pose.bones[b].matrix
                Q[i, k] = C @ np.array(m.to_3x3().normalized()) @ R0[k].T @ C.T; P[i, k] = C @ np.array(m.translation)
        O[f'Q{n}'] = Q.astype(np.float32); O[f'P{n}'] = P.astype(np.float32)
    np.savez_compressed(out, **O)


def q2m(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0)
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def m2q(m):
    m = m.reshape(-1, 3, 3); K = np.zeros((len(m), 4, 4)); t = lambda i, j: m[:, i, j]
    K[:, 0, 0] = t(0, 0) - t(1, 1) - t(2, 2); K[:, 1, 1] = t(1, 1) - t(0, 0) - t(2, 2); K[:, 2, 2] = t(2, 2) - t(0, 0) - t(1, 1); K[:, 3, 3] = t(0, 0) + t(1, 1) + t(2, 2)
    K[:, 0, 1] = K[:, 1, 0] = t(0, 1) + t(1, 0); K[:, 0, 2] = K[:, 2, 0] = t(0, 2) + t(2, 0); K[:, 1, 2] = K[:, 2, 1] = t(1, 2) + t(2, 1)
    K[:, 0, 3] = K[:, 3, 0] = t(2, 1) - t(1, 2); K[:, 1, 3] = K[:, 3, 1] = t(0, 2) - t(2, 0); K[:, 2, 3] = K[:, 3, 2] = t(1, 0) - t(0, 1)
    return np.linalg.eigh(K)[1][:, :, -1]


def ry(a): return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])


def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
b = open(os.path.join(R, 'pole3/mot.bin'), 'rb').read(); _n, _p = struct.unpack('<II', b[:8]); HD = json.loads(b[8:8 + _n]); BN = HD['bones']
OP = np.frombuffer(b, np.float32, _p, 8 + _n).reshape(-1, 3); OQ = np.frombuffer(b[8 + _n + _p * 4:], np.int16).reshape(-1, 23, 4) / 32767
# скелет игры: повороты костей в исходной позе и отступы от родителя
g = open(os.path.join(R, 'press/m/p/P_Sports_Male_03.glb'), 'rb').read(); _l = struct.unpack('<I', g[12:16])[0]; GJ = json.loads(g[20:20 + _l])
ND = {x.get('name'): x for x in GJ['nodes']}
OFF = np.array([np.array(ND[k].get('translation', [0, 0, 0])) / 100 for k in BN]); W0 = [None] * 23
for i, k in enumerate(BN):
    m = q2m(ND[k].get('rotation', [0, 0, 0, 1])); W0[i] = m if PAR[i] < 0 else W0[PAR[i]] @ m
W0 = np.array(W0)


def tpose():
    """наш скелет в позе набора: руки в стороны, ноги прямо вниз"""
    W = W0.copy(); L = [q2m(ND[k].get('rotation', [0, 0, 0, 1])) for k in BN]
    aim = {8: [1, 0, 0], 9: [1, 0, 0], 12: [-1, 0, 0], 13: [-1, 0, 0], 15: [0, -1, 0], 16: [0, -1, 0], 19: [0, -1, 0], 20: [0, -1, 0]}
    for i in range(1, 23):
        W[i] = W[PAR[i]] @ L[i]
        if i in aim: W[i] = between(W[i] @ OFF[i + 1], np.array(aim[i], float)) @ W[i]
        if i in (10, 14): W[i] = W[i - 1] @ L[i]
        if i in (17, 21): W[i] = W0[i]
    return W


WT = tpose()


def fk(W, p):
    N = np.zeros((len(W), 23, 3)); N[:, 0] = p
    for i in range(1, 23): N[:, i] = N[:, PAR[i]] + np.einsum('nij,j->ni', W[:, PAR[i]], OFF[i])
    return N


def old(k):
    c = HD['c'][k]; o, n = c['o']; L = q2m(OQ[o:o + n]); W = L.copy()
    for i in range(1, 23): W[:, i] = W[:, PAR[i]] @ L[:, i]
    return W, OP[o:o + n].astype(float)


class Clip:
    """n номер записи, f кадр касания, a и b секунды до и после него, fps, mir отразить, rev задом наперёд"""
    def __init__(s, Z, n, f, a, b, fps=30, mir=0, yaw=None, k=1.):
        T = np.arange(int(round((a + b) * fps)) + 1) / fps - a; x = np.clip(f + T * 60 * k, 1, len(Z[f'P{n}']) - 1); i = np.minimum(np.floor(x).astype(int), len(Z[f'P{n}']) - 2); u = (x - i)[:, None]
        P = Z[f'P{n}'][:, 0].astype(float); s.p = P[i] * (1 - u) + P[i + 1] * u
        q = m2q(Z[f'Q{n}'][np.stack([i, i + 1], 1)].astype(float)).reshape(len(T), 2, 23, 4); q[:, 1] *= np.where((q[:, 0] * q[:, 1]).sum(-1, keepdims=True) < 0, -1, 1)
        q = q[:, 0] * (1 - u[..., None]) + q[:, 1] * u[..., None]; s.D = q2m(q / np.linalg.norm(q, axis=-1, keepdims=True))
        s.T, s.fps, s.t = T, fps, -a
        if mir: M = np.diag([-1., 1, 1]); s.D = M @ s.D[:, [0, 1, 2, 3, 4, 5, 6, 11, 12, 13, 14, 7, 8, 9, 10, 19, 20, 21, 22, 15, 16, 17, 18]] @ M; s.p[:, 0] *= -1
        s.p -= [s.p[np.abs(T).argmin(), 0], 0, s.p[np.abs(T).argmin(), 2]]; s.p[:, 1] = .0992 + (s.p[:, 1] - .075) * .92; s.p[:, [0, 2]] *= .92
        if yaw is not None: s.turn(yaw)

    def turn(s, a): r = ry(np.radians(a)); s.D = r @ s.D; s.p = s.p @ r.T; return s

    @property
    def W(s): return np.stack([s.D[:, MAP[i]] @ WT[i] for i in range(23)], 1)

    def at0(s, i): return fk(s.W, s.p)[np.abs(s.T).argmin(), i]

    def stay(s, A=.22, back=(.2, .6)):
        """удар: тело немного подаётся вперёд и возвращается, остальное ведёт игра"""
        d = s.p[:, [0, 2]]; l = np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; s.p[:, [0, 2]] = d / l * A * np.tanh(l / A) * (1 - ss(*back, s.T))[:, None]; return s

    def shift(s, x, z, lim=.16): s.p[:, 0] += np.clip(x, -lim, lim); s.p[:, 2] += np.clip(z, -lim, lim); return s

    def ground(s):
        """стоящая стопа не ниже травы и не висит над ней"""
        N = fk(s.W, s.p); lo = np.minimum(N[:, [18, 22], 1].min(1) - .018, N[:, [17, 21], 1].min(1) - .085); s.p[:, 1] -= np.minimum(lo, 0); return s

    def loop(s, amp=.12):
        c = s.p[:, [0, 2]]; c -= c.mean(0); s.p[:, [0, 2]] = amp * np.tanh(c / amp); return s


def build(Z):
    O = {}
    def kick(name, n, f, foot, yaw, a=.42, b=.75, ref='shot', A=.22):
        for m in (0, 1):
            left = foot ^ m; c = Clip(Z, n, f, a, b, mir=m, yaw=yaw * (-1 if m else 1)); c.stay(A).ground(); r = ref + ('L' if left else ''); w, p = old(r)
            i = 18 if left else 22; o = fk(w, p)[int(round(-HD['c'][r]['t'] * 30)), i]; v = c.at0(i); c.shift(o[0] - v[0], o[2] - v[2]); O[name + ('L' if left else '')] = c
    kick('pass', 8, 83, 0, -1, a=.36, b=.7, ref='pass')
    kick('shot', 9, 154, 1, 14); kick('shot2', 10, 392, 0, 22); kick('shot3', 11, 293, 0, -8)
    # приём: та же нога выходит к мячу и гасит его, запись удара щекой идёт задом наперёд
    for m in (0, 1):
        c = Clip(Z, 8, 84, .3, .45, mir=m, k=-.35); c.stay(.1, (.1, .4)).ground(); O['recv' + ('L' if m else '')] = c
    # отбор стоя: выпад вперёд
    kick('poke2', 18, 293, 0, 0, a=.3, b=.55, ref='poke', A=.35); kick('poke3', 19, 449, 0, 0, a=.3, b=.5, ref='poke', A=.35)
    O['throwin'] = Clip(Z, 7, 400, 1.2, .7, yaw=0).stay(.15).ground()
    # вратарь
    for m in (0, 1):
        c = Clip(Z, 15, 314, .42, .95, mir=m); c.p[:, [0, 2]] -= c.p[0, [0, 2]]; c.p[:, 2] = np.clip(c.p[:, 2], -.12, .12); c.ground(); N = fk(c.W, c.p); k = np.abs(c.T).argmin()
        c.x = float(abs(N[k, [10, 14], 0]).mean()); c.y = float(N[k, [10, 14], 1].mean()); O['leap' + ('' if m else 'L')] = c
    O['scoop'] = Clip(Z, 17, 420, .42, .8).stay(.2, (.5, .8)).ground()
    O['ready'] = Clip(Z, 17, 60, 0, 4.6, fps=15).loop().ground(); O['guard'] = Clip(Z, 18, 50, 0, 3.6, fps=15).loop(.2).ground(); O['guard2'] = Clip(Z, 19, 160, 0, 4.2, fps=15).loop(.2).ground()
    # радость
    O['joy3'] = Clip(Z, 13, 20, 0, 3.1, fps=15).loop(.15).ground(); O['bound'] = Clip(Z, 14, 82, .8, 1.1).stay(.35, (.7, 1.1)).ground()
    a, z = Clip(Z, 12, 14, .15, 2.2), Clip(Z, 12, 48, 0, .75, k=-1)
    for q in ('D', 'p', 'T'): setattr(a, q, np.concatenate([getattr(a, q), getattr(z, q)[1:] + (a.T[-1] if q == 'T' else 0)]))
    c = a.p[:, [0, 2]]; a.p[:, [0, 2]] = .1 * np.tanh((c - c[0]) / .1); O['kneel'] = a.ground()
    return O


def pack(O):
    H, qs, ps, at = {}, [], [], 0
    for k, c in O.items():
        W = c.W; L = W.copy()
        for i in range(1, 23): L[:, i] = np.swapaxes(W[:, PAR[i]], -1, -2) @ W[:, i]
        q = m2q(L).reshape(-1, 23, 4)
        for i in range(1, len(q)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
        qs.append(np.round(q * 32767).astype(np.int16)); ps.append(c.p.astype(np.float32)); H[k] = {'o': [at, len(q)], 't': round(float(c.t), 3), 'f': c.fps}
        if hasattr(c, 'x'): H[k].update(x=round(c.x, 2), y=round(c.y, 2))
        at += len(q)
    p = np.concatenate(ps); j = json.dumps({'bones': BN, 'c': H}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    f = os.path.join(R, 'pole3/moc.bin'); open(f, 'wb').write(struct.pack('<II', len(j), p.size) + j + p.tobytes() + np.concatenate(qs).tobytes()); print(os.path.getsize(f) // 1024, 'КБ', {k: v['o'][1] for k, v in H.items()})


if __name__ == '__main__':
    if sys.argv[1] == 'fbx': fbx(sys.argv[2], sys.argv[3])
    else: pack(build(np.load(sys.argv[2])))
