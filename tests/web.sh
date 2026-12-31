#!/usr/bin/env bash
# The tests of run.sh inside of a browser, and the examples with a mouse and keys: ./web.sh. It needs Node and Chromium
set -euo pipefail
cd "$(dirname "$0")/.."
./lib/web/build.sh
command -v node > /dev/null && command -v "${CHROMIUM:-chromium}" > /dev/null || { echo "no Node or no Chromium: the web wasn't tested"; exit 0; }
page=target/wasm64-web/native-bin/index.html; pages=$(mktemp -d); trap 'rm -rf "$pages"' EXIT
web_it() { (cd "$1" && rm -f "$page" && "${CARLA:-carla}" build -t wasm64-web "${@:3}" > build.log 2>&1; [ -f "$page" ] || { cat build.log; exit 1; }; rm build.log; cp "$page" "$pages/$2.html"); }
web_it tests suite
node tests/web.mjs "$pages/suite.html"
for app in counter gallery studio fonts calculator chess/main main browser/main; do web_it . "${app%%/*}" -m "example/$app.crl"; done
running=(); for app in counter gallery studio fonts calculator chess main browser; do node tests/web.mjs "$pages/$app.html" tests/web/apps.mjs & running+=($!); done
for one in "${running[@]}"; do wait "$one"; done
