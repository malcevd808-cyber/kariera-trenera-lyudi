"""Имена в игре общие для всех файлов. Ищет имя, объявленное в двух файлах через const, let или class: такая игра не запустится."""
import os, re, sys
R = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'game', 'src'); h = open(os.path.join(R, 'index.html'), encoding='utf-8').read()
seen, bad = {}, []
for f in re.findall(r'<script src="([^"/]+\.js)"', h):
    if f in ('db.js', 'trx.js'): continue
    t, n = open(os.path.join(R, f), encoding='utf-8').read(), set(); k = None
    for line in t.split('\n'):
        m = re.match(r'(const|let|class|(?:async )?function\*?)\s+([\w$]+)', line)
        if m: n.add((m[2], 'f' if 'function' in m[1] else 'c')); k = m[1]
        elif re.match(r'\S', line): k = None
        elif k in ('const', 'let'):
            m = re.match(r'  ([\w$]+)\s*(=[^=]|,\s*$|;\s*$)', line)
            if m: n.add((m[1], 'c'))
    for x, kind in n:
        if x in seen and seen[x][0] != f and 'c' in (kind, seen[x][1]): bad.append(f'{x}: {seen[x][0]} и {f}')
        seen.setdefault(x, (f, kind))
print('ОШИБКИ одно имя в двух файлах\n    ' + '\n    '.join(bad) if bad else 'OK     имена не повторяются'); sys.exit(bool(bad))
