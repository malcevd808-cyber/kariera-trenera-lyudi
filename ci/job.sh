#!/bin/bash
# bash ci/job.sh <часть>: test-<имя>, lab-<сцена>, dump, kadry-<вид>
set -u
P=$1; O=/tmp/out; mkdir -p $O
S=$(date +%s); t() { echo "[$(( $(date +%s) - S )) с] $*"; }
sudo sysctl -q -w kernel.apparmor_restrict_unprivileged_userns=0 2>/dev/null
npm ci --no-audit --no-fund 2>&1 | tail -3; t npm
case $P in
  dump) node ci/dump.mjs $O; exit $? ;;
  fmt) # оформление кода и готовый trx.js
    npx prettier --write game/lib3/golova.js game/lib3/pryadi.js game/lib3/telo.js game/lib3/pole3.entry.js game/lib3/oblik.entry.js game/lib3/press.entry.js game/src/oblik.js game/src/bust.js game/src/oblik.css; c=$?
    npm run lib3 2>&1 | tail -3; mkdir -p $O/f; cp --parents game/lib3/*.js game/src/oblik.js game/src/bust.js game/src/oblik.css game/src/trx.js $O/f; exit $c ;;
  zip*) # zip1-test-oblik: сдаваемый архив поверх чистой исходной копии
    N=${P%%-*}; N=${N#zip}; R=$PWD; mkdir /tmp/clean; git fetch -q --depth 1 origin $(cat ci/bylo.txt)
    git archive FETCH_HEAD game tests tools docs package.json package-lock.json USTROYSTVO.md ZADANIE-LYUDI.md kak-seychas | tar -x -C /tmp/clean
    cd /tmp/clean && unzip -qo $R/sdacha/lyudi-$N.zip && while read -r f; do [ -n "$f" ] && rm -v "$f" >/dev/null; done < UDALIT.txt
    cp -r $R/ci ci; cp game/src/trx.js /tmp/trx0.js; npm ci --no-audit --no-fund 2>&1 | tail -1; npm run lib3 2>&1 | tail -2
    cmp game/src/trx.js /tmp/trx0.js && echo 'trx.js из архива совпал с собранным заново'; du -sh game; P=${P#*-} ;;
esac
# at-<коммит>-apkm: та же проверка на игре из этого коммита, для сравнения
case $P in at-*) X=${P#at-}; C=${X%%-*}; git fetch -q --depth 1 origin $C && rm -rf game && git checkout -q FETCH_HEAD -- game; P=${X#*-}; t "игра из $C" ;; esac
case $P in oldtest-*) S0=$(cat ci/bylo.txt); git fetch -q --depth 1 origin $S0 && rm -rf game && git checkout -q FETCH_HEAD -- game; P=test-${P#oldtest-}; t 'исходная игра' ;; esac
case $P in old-*) S0=$(cat ci/bylo.txt); git fetch -q --depth 1 origin $S0 && rm -rf game && git checkout -q FETCH_HEAD -- game; P=lab-${P#old-}; t 'исходная игра' ;; esac
npm run lib3 2>&1 | tail -4 || exit 1; t lib3
ls -la game/src/trx.js
npm run web 2>&1 | tail -1; t web
case $P in
  apk) # неподписанный APK и проба на эмуляторе Android 13
    bash ci/apk/sborka.sh $O || exit 1; t apk; bash ci/apk/emul.sh $O/../proba-test.apk $O; c=$?; t "эмулятор код $c"; exit $c ;;
  apkm) bash ci/apk/sborka.sh $O || exit 1; MATCH=1 bash ci/apk/emul.sh $O/../proba-test.apk $O; c=$?; t "эмулятор код $c"; exit $c ;;
  apkb) bash ci/apk/sborka.sh $O; exit $? ;;
  test-*)
    # кубков в присланном архиве нет, проверке gala нужен любой файл с этим именем: только на сервере, в игру не попадает
    for s in '' _m _s; do [ -f game/img/tr/GOLD$s.webp ] || cp "$(ls game/img/tr/*.webp | head -1)" game/img/tr/GOLD$s.webp; done
    pip install --quiet --break-system-packages playwright==1.* Pillow 2>&1 | tail -2; t pip
    X=${P#test-}; A=$(echo "$X" | grep -o '+.*' | tr '+' ' ' | sed 's/schet1/счёт1/;s/schet/счёт/;s/igra/игра/;s/dop/доп/;s/zapas/запас/;s/pamyat/память/;s/portrety/портреты/;s/tablica/таблица/;s/foto/фото/;s/vneshnost/внешность/;s/sceny/сцены/')
    [ -f tests/vid_old.json ] || export ONLY=speed # vid сверяет со старым видом по файлу владельца, без него меряем скорость
    WWW=$PWD/game/dist PYTHONPATH=$PWD/ci/pw timeout 3300 python3 tests/${X%%+*}.py $A
    c=$?; t "тест $X код $c"; mkdir -p $O/out; cp -r tests/out/. $O/out/ 2>/dev/null; exit $c ;;
  kadry-*)
    KLUB="${KLUB:-Manchester United}" timeout 600 node tools/kadry.mjs ${P#kadry-}; c=$?
    mkdir -p $O/kadry; cp kadry/*.jpg $O/kadry/; exit $c ;;
  lab-*)
    X=${P#lab-}; timeout 900 node ci/lab.mjs ci/lab/${X%%+*}.js $O $(echo "$X" | grep -o '+.*' | tr -d '+'); c=$?; t "lab код $c"; exit $c ;;
esac
