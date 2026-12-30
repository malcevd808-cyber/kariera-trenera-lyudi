#!/bin/bash
# ci.sh st | get part... каждый забор в своей временной папке, чтобы не мешать друг другу
R=malcevd808-cyber/kariera-trenera-lyudi; G=/home/claude/kariera-trenera-lyudi; U=$(git -C $G remote get-url origin)
case $1 in
st) id=$(timeout 20 gh api "repos/$R/actions/runs?per_page=1" --jq '.workflow_runs[0].id'); timeout 20 gh api "repos/$R/actions/runs/$id/jobs?per_page=50" --jq '.jobs[]|[.name,.status,.conclusion,((.completed_at//"")|.[11:19])]|@tsv';;
get) shift; for p in "$@"; do T=$(mktemp -d); git -C $T init -q; if timeout 100 git -C $T fetch -q --depth 1 "$U" "out-$p" 2>/dev/null; then rm -rf "/tmp/k/o/$p"; mkdir -p "/tmp/k/o/$p"; git -C $T archive FETCH_HEAD | tar -x -C "/tmp/k/o/$p"; git -C $T log -1 --format=%s FETCH_HEAD > "/tmp/k/o/$p/.sha"; echo "== $p"; tail -${N:-12} "/tmp/k/o/$p/log.txt" | cut -c1-400; else echo "== $p: нет"; fi; rm -rf "$T"; done;;
esac
