#!/bin/bash
# Собирает веб-версию в game/dist (её можно открыть в браузере через локальный сервер)
set -e
cd "$(dirname "$0")"; rm -rf dist; mkdir -p dist/fonts
cp src/*.js src/*.css src/index.html dist/; cp fonts/*.woff2 dist/fonts/; cp -r img dist/img; cp -r snd dist/snd
