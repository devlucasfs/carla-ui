#!/usr/bin/env bash
# Builds the bridge, the examples and the tests, and runs these without a screen: ./run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
./lib/build.sh
./lib/web/build.sh
bin=target/x86_64-linux/native-bin/bin
make_it() { (cd "$1" && rm -f "$bin" && "${CARLA:-carla}" build "${@:2}" > build.log 2>&1; [ -x "$bin" ] && ! grep -q WARN build.log || { cat build.log; exit 1; }; rm build.log); }
make_it . -m example/gallery.crl
make_it . -m example/counter.crl
make_it . -m example/studio.crl
make_it . -m example/fonts.crl
make_it . -m example/calculator.crl
make_it . -m tests/fonts/main.crl
python3 tests/fonts.py "$bin"
make_it . -m example/chess/main.crl
make_it . -m tests/chess/main.crl
timeout 60 "./$bin"
make_it .
# the browser needs qt6-webengine, and Python for the pages of its test
if [ -f libs/libcarla-ui-web.so ]; then
    make_it . -m example/browser/main.crl
    make_it . -m tests/browser/main.crl
    python3 tests/browser.py "$bin"
fi
make_it tests
cd tests
QT_QPA_PLATFORM=offscreen timeout 90 "./$bin"
cd ..
./tests/web.sh
