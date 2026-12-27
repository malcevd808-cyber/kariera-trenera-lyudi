#!/bin/bash
# Первый запуск: ничего не ставится, только то, что уже есть на сервере GitHub
set -u
google-chrome --version; node -v; python3 -V; nproc
npm run web
KLUB="Manchester United" timeout 400 node tools/kadry.mjs sostav
mkdir -p /tmp/out/sostav && cp kadry/*.jpg /tmp/out/sostav/
