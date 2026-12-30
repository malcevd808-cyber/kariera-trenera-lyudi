"""Подпись APK, схема v2. Ключ сюда не кладут: путь к нему передают при запуске.
  python3 podpis.py klyuch.pem cert.der vhod.apk vyhod.apk      (вход уже выровнен zipalign)"""
import hashlib, struct, subprocess, sys

key, cert, src, dst = sys.argv[1:5]
u = lambda n: struct.pack('<I', n)
lp = lambda b: u(len(b)) + b
d = open(src, 'rb').read(); e = d.rfind(b'PK\x05\x06'); cs, co = struct.unpack('<II', d[e + 12:e + 20]); assert co + cs == e and d[co:co + 4] == b'PK\x01\x02'
A, C, E = d[:co], d[co:e], d[e:]
ch = []
for p in (A, C, E):
    for i in range(0, len(p), 1 << 20): b = p[i:i + (1 << 20)]; ch.append(hashlib.sha256(b'\xa5' + u(len(b)) + b).digest())
dg = hashlib.sha256(b'\x5a' + u(len(ch)) + b''.join(ch)).digest(); ALG = u(0x0103)
sd = lp(lp(ALG + lp(dg))) + lp(lp(open(cert, 'rb').read())) + lp(b'')
sig = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', key], input=sd, capture_output=True, check=True).stdout
pub = subprocess.run(['openssl', 'pkey', '-in', key, '-pubout', '-outform', 'DER'], capture_output=True, check=True).stdout
v = lp(lp(lp(sd) + lp(lp(ALG + lp(sig))) + lp(pub)))
pr = struct.pack('<QI', len(v) + 4, 0x7109871a) + v; n = len(pr) + 24
bl = struct.pack('<Q', n) + pr + struct.pack('<Q', n) + b'APK Sig Block 42'
open(dst, 'wb').write(A + bl + C + E[:16] + u(co + len(bl)) + E[20:])
print('подписан', dst, len(A + bl + C + E) // 1000, 'КБ')
