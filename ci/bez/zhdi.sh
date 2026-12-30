#!/bin/bash
# zhdi.sh часть...: до 85 с ждёт итоги текущего коммита (или H=...), разом
G=/home/claude/kariera-trenera-lyudi; H=${H:-$(git -C $G rev-parse HEAD)}; R=malcevd808-cyber/kariera-trenera-lyudi; E=$(( $(date +%s) + ${W:-85} ))
while :; do no=(); for p in "$@"; do m=$(timeout 15 gh api "repos/$R/commits/out-${p//+/%2B}" --jq .commit.message 2>/dev/null); case "$m" in *$H*) ;; *) no+=("$p");; esac; done; [ ${#no[@]} = 0 ] && break; [ $(date +%s) -gt $E ] && break; sleep 8; done
echo "не готово: ${no[*]}"
for p in "$@"; do case " ${no[*]} " in *" $p "*) ;; *) N=${N:-14} /tmp/k/ci.sh get "$p" | grep -v "npm\|lib3\|trx.js\|Done\|^$\|\] web\|pip$\|ошибок страницы нет" | tail -${L:-6} | cut -c1-230;; esac; done
