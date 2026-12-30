#!/bin/bash
# r.sh сцена папка-игры [ARG] [папка снимков]
cd /tmp/k/gl; DISPLAY=:77 R=/tmp/k/$2 timeout ${T:-110} /root/.bun/bin/bun lab.js $1 /tmp/k/gl/${4:-o} $3 2>&1 | grep -v "^отказ TypeError: null is not\|    at .*игра:\|^llvmpipe" | cut -c1-500 | head -${N:-40}
