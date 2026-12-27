"""Движения людей у поля: скамейка, тренеры, врачи. Берёт записи из img/press/clips.bin (Microsoft Rocketbox, лицензия MIT)
и складывает нужные в img/pole3/live.bin в том же виде, что mot.bin. Запуск: python3 game/lib3/pole3.clips.py"""
import json, os, struct
import numpy as np

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
# имя в матче: запись, шаг прореживания, сколько кадров взять
L = {
    'sit1': ('m_sit_chair_idle_neutral_01', 3, 195), 'sit2': ('m_sit_chair_idle_look_around', 2, 131), 'sit3': ('m_sit_chair_idle_waiting_01', 3, 195),
    'sitdn': ('m_sit_down_chair_01', 1, 45),
    'talk': ('m_gestic_talk_excited_01', 1, 90), 'angry': ('m_gestic_talk_angry_01', 1, 90), 'sure': ('m_gestic_talk_self_assured_01', 2, 150),
    'clap2': ('m_claphands_01', 1, 60), 'crouch': ('m_crouch_idle', 2, 104), 'joy1': ('m_cheer_03', 1, 64), 'joy2': ('m_cheer_05', 1, 96), 'stand': ('m_idle_neutral_02', 3, 195),
}


def head(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[:4])[0]
    return b, json.loads(b[8:8 + n]), 8 + n


m, mh, _ = head(os.path.join(R, 'pole3/mot.bin')); BN = mh['bones']
b, h, o = head(os.path.join(R, 'press/clips.bin')); C = h['clips']
pn = max(c['p'] + c['n'] * 3 for c in C.values())
P = np.frombuffer(b, np.float32, pn, o); Q = np.frombuffer(b[o + pn * 4:len(b) - (len(b) - o - pn * 4) % 2], np.int16)


def take(name):
    c = C[name]; t = {}
    for i, off, n in c['b']:
        a = Q[off:off + n * 4].reshape(n, 4); t[h['bones'][i]] = np.repeat(a, c['n'], 0) if n == 1 else a
    return c, t


ic, it = take('m_idle_neutral_01'); outQ, outP, H, at = [], [], {}, 0
for k, (name, st, n) in L.items():
    c, t = take(name); ix = np.arange(0, min(n, c['n']), st)
    outQ.append(np.stack([t[x][ix] if x in t else np.repeat(it[x][:1], len(ix), 0) for x in BN], 1))
    p = P[c['p']:c['p'] + c['n'] * 3].reshape(-1, 3)[ix] / 100 if 'Bip01' in t else np.repeat(P[ic['p']:ic['p'] + 3][None] / 100, len(ix), 0)
    outP.append(p.astype(np.float32)); H[k] = {'o': [at, len(ix)], 't': 0, 'f': c['f'] / st}; at += len(ix)
p, q = np.concatenate(outP), np.concatenate(outQ).astype(np.int16)
j = json.dumps({'bones': BN, 'g': {}, 'c': H}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(os.path.join(R, 'pole3/live.bin'), 'wb').write(struct.pack('<II', len(j), p.size) + j + p.tobytes() + q.tobytes())
print(at, 'кадров', os.path.getsize(os.path.join(R, 'pole3/live.bin')) // 1024, 'КБ', {k: outP[i][0].round(2).tolist() for i, k in enumerate(H)})
