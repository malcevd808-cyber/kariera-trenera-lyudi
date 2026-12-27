#!/bin/bash
# res.sh часть...: итог, если уже есть
cd /home/claude/kariera-trenera-lyudi
for p in "$@"; do if git ls-remote --heads origin "out-$p" | grep -q .; then N=${N:-14} /tmp/k/ci.sh get $p 2>&1 | grep -v "npm\|lib3\|trx.js\|Done\|^$\|web" | cut -c1-240 | tail -${L:-9}; else echo "== $p: ещё нет"; fi; done; true
