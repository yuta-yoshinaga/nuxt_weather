#!/usr/bin/env bash
# ビルド済みサーバーを起動し、トップページが 200 を返すことを確かめる。
#
# `nuxt build` は、実行時に要るモジュールを出力へ入れ損ねても成功する。
# nitropack 2.14 への更新では vue 本体が漏れ、CI は全部緑のまま画面が 500 になった。
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

port=${SMOKE_PORT:-3999}
log=$(mktemp)
PORT=$port node .output/server/index.mjs >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null; rm -f "$log"' EXIT

status=000
for _ in $(seq 1 30); do
  # 起動に失敗したサーバーを待ち続けない。同じ port の別サーバーを誤って見ることも防ぐ。
  kill -0 "$pid" 2>/dev/null || break
  status=$(curl -s -o /dev/null --max-time 5 -w '%{http_code}' "http://localhost:$port/")
  [ "$status" != 000 ] && break
  sleep 0.5
done

if [ "$status" = 200 ] && kill -0 "$pid" 2>/dev/null; then
  echo "smoke: GET / -> 200"
  exit 0
fi
echo "smoke: GET / -> $status (200 を期待)" >&2
head -n 30 "$log" >&2
exit 1
