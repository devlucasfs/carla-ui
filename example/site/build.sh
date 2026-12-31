#!/usr/bin/env bash
# The page of Carla and its docs as a folder: ./build.sh [folder], and then ./serve.py to see it, or `vercel deploy` in the folder
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); . "$here/app.sh"; cd "$root"
to=${1:-target/site}
./lib/web/build.sh
"${CARLA:-carla}" build -t wasm64-web -m example/site/main.crl
[ $# -gt 0 ] || rm -rf "$to"/{assets,apps}           # only of the folder that is always of this script
mkdir -p "$to/assets" "$to/apps"
cp -f target/wasm64-web/native-bin/index.html "$to/index.html"; cp -f "$here"/{vercel.json,flutter_service_worker.js} "$to/"; cp -f "$here"/assets/* "$to/assets/"
# what Google, Discord, X and Telegram read. None of them runs the page, and the picture needs its whole address
python3 - "$to/index.html" "$here/head.html" "${SITE_URL:-https://carla-lang.vercel.app}" <<'P'
import sys
page, head, site = sys.argv[1:]
text = open(page).read(); assert text.count("<title>carla</title>\n") == 1
open(page, "w").write(text.replace("<title>carla</title>\n", open(head).read().replace("SITE/", site.rstrip("/") + "/")))
P
# with the fonts of Google inside: the page asks nothing to nobody
fonts=${XDG_CACHE_HOME:-$HOME/.cache}/carla-ui/site-fonts
[ -f "$fonts/JetBrainsMono.css" ] || python3 fonts/get.py "Josefin Sans" Poppins "JetBrains Mono" --icons rounded --no-italic --dir "$fonts"
python3 fonts/get.py --page "$to/index.html" --dir "$fonts"
# what runs in a window, at the same time. Only one of them has a font of its own
for one in "$here"/examples/carla_ui/*.crl "$here/play/wall.crl" example/{studio,calculator}.crl; do build_app "$one" "$to/apps/$(basename "$one" .crl).html" & done
build_app example/chess/main.crl "$to/apps/chess.html" & wait_all
[ -f "$fonts-apps/Inter.css" ] || python3 fonts/get.py Inter --no-italic --subsets latin --dir "$fonts-apps"
python3 fonts/get.py --page "$to/apps/charts.html" --dir "$fonts-apps"
