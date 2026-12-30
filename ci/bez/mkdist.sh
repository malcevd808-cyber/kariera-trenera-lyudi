#!/bin/bash
# bash mkdist.sh <корень> <папка>: игра для снимков здесь
set -e
rm -rf "/tmp/k/$2"; mkdir -p "/tmp/k/$2"; cd $1/game; cp src/*.js src/*.css src/index.html "/tmp/k/$2/"; ln -s $1/game/img "/tmp/k/$2/img"; [ "$3" = same ] || bash /tmp/k/gl/build.sh $1 "/tmp/k/$2/trx.js"
