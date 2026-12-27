#!/bin/bash
# bash ci/job.sh <часть>: test-<имя>, lab-<сцена>, dump, kadry-<вид>
set -u
P=$1; O=/tmp/out; mkdir -p $O
S=$(date +%s); t() { echo "[$(( $(date +%s) - S )) с] $*"; }
sudo sysctl -q -w kernel.apparmor_restrict_unprivileged_userns=0 2>/dev/null
npm ci --no-audit --no-fund 2>&1 | tail -3; t npm
case $P in
  dump) node ci/dump.mjs $O; exit $? ;;
esac
case $P in oldtest-*) S0=$(cat ci/bylo.txt); git fetch -q --depth 1 origin $S0 && rm -rf game && git checkout -q FETCH_HEAD -- game; P=test-${P#oldtest-}; t 'исходная игра' ;; esac
case $P in old-*) S0=$(cat ci/bylo.txt); git fetch -q --depth 1 origin $S0 && rm -rf game && git checkout -q FETCH_HEAD -- game; P=lab-${P#old-}; t 'исходная игра' ;; esac
npm run lib3 2>&1 | tail -4 || exit 1; t lib3
ls -la game/src/trx.js
npm run web 2>&1 | tail -1; t web
case $P in
  test-*)
    # кубков в присланном архиве нет, проверке gala нужен любой файл с этим именем: только на сервере, в игру не попадает
    for s in '' _m _s; do [ -f game/img/tr/GOLD$s.webp ] || cp "$(ls game/img/tr/*.webp | head -1)" game/img/tr/GOLD$s.webp; done
    pip install --quiet --break-system-packages playwright==1.* Pillow 2>&1 | tail -2; t pip
    X=${P#test-}; A=$(echo "$X" | grep -o '+.*' | tr '+' ' ' | sed 's/schet1/счёт1/;s/schet/счёт/;s/igra/игра/;s/dop/доп/;s/zapas/запас/;s/pamyat/память/;s/portrety/портреты/;s/vneshnost/внешность/;s/sceny/сцены/')
    WWW=$PWD/game/dist PYTHONPATH=$PWD/ci/pw timeout 1300 python3 tests/${X%%+*}.py $A
    c=$?; t "тест $X код $c"; mkdir -p $O/out; cp -r tests/out/. $O/out/ 2>/dev/null; exit $c ;;
  kadry-*)
    KLUB="${KLUB:-Manchester United}" timeout 600 node tools/kadry.mjs ${P#kadry-}; c=$?
    mkdir -p $O/kadry; cp kadry/*.jpg $O/kadry/; exit $c ;;
  lab-*)
    X=${P#lab-}; timeout 900 node ci/lab.mjs ci/lab/${X%%+*}.js $O $(echo "$X" | grep -o '+.*' | tr -d '+'); c=$?; t "lab код $c"; exit $c ;;
esac
