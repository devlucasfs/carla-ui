#!/usr/bin/env bash
# The pictures of the page, in ../assets. The processors are chip.html, and so is the banner. The covers of the
# frameworks are ui.html and http.html, with windows of ../examples/carla_ui and of studio.crl, really running. It needs what tests/web.sh needs, and Python with Pillow
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); . "$here/../app.sh"
fonts=${XDG_CACHE_HOME:-$HOME/.cache}/carla-ui/site-fonts
[ -f "$fonts/Poppins.css" ] || { echo "run ../build.sh first: it brings the fonts"; exit 1; }
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
mkdir "$work/shots"; cp "$here"/*.{html,css} "$work"; ln -s "$fonts" "$work/fonts"

app() {     # name, size, code
    build_app "$3" "$work/$1.app.html"
    NAME=$1 SIZE=$2 OUT=$work/shots/$1.png node "$root/tests/web.mjs" "$work/$1.app.html" "$here/shots.mjs"
}
chip() {
    python3 - "$here" "$work" "$1" <<'P'
import base64, io, sys
from PIL import Image, ImageFilter
here, work, name = sys.argv[1:]
bat = io.BytesIO(); small = Image.open(here + "/bat.webp").getchannel("A")
# it is small: bigger, and with its border made again, because it is seen from near
big = small.resize((small.width * 4, small.height * 4), Image.LANCZOS).filter(ImageFilter.GaussianBlur(10)).point(lambda a: max(0, min(255, (a - 128) * 6 + 128)))
shape = Image.new("RGBA", big.size, "white"); shape.putalpha(big); shape.save(bat, "PNG")
page = open(here + "/chip.html").read().replace('= "CHIP"', f'= "{name}"').replace("BAT", "data:image/png;base64," + base64.b64encode(bat.getvalue()).decode())
open(f"{work}/{name}.html", "w").write(page)
P
    NAME=$1 SIZE=${2:-800x800} OUT=$work/shots/$1.png node "$root/tests/web.mjs" "$work/$1.html" "$here/shots.mjs"
}
cover() { NAME=$1 SIZE=1600x900 OUT=$work/shots/carla-$1.png node "$root/tests/web.mjs" "$work/$1.html" "$here/shots.mjs"; }

examples=$here/../examples/carla_ui
app a_form 420x450 "$examples/a_form.crl" & app charts 620x320 "$examples/charts.crl" &
app studio 1280x800 "$root/example/studio.crl" & app studio_phone 390x800 "$root/example/studio.crl" & wait_all
# the ones of the shelf
app chess 880x612 "$root/example/chess/main.crl" & app wall 740x620 "$here/../play/wall.crl" & app calculator 340x500 "$root/example/calculator.crl" & wait_all
for one in chess wall studio calculator; do cp "$work/shots/$one.png" "$work/shots/play_$one.png"; done
cover ui & cover http & chip x86_64 & chip apple & wait_all
chip aarch64 & chip stm32 & chip esp32 & chip riscv & wait_all
chip atmega328p & chip your_chip & chip carla 1600x900 & wait_all

python3 - "$work/shots" "$here/../assets" <<'P'
import sys
from PIL import Image, ImageDraw
def over_a_color(window):       # it is tall, and the card is wide: the window in the middle, over the colors of Carla
    size = (1600, 1000); back = Image.linear_gradient("L").rotate(90).resize(size)
    back = Image.composite(Image.new("RGB", size, "#FF4081"), Image.new("RGB", size, "#6A1B7A"), back)
    window = window.resize((window.width * 900 // window.height, 900), Image.LANCZOS)
    corners = Image.new("L", window.size); ImageDraw.Draw(corners).rounded_rectangle((0, 0, window.width - 1, window.height - 1), 30, 255)
    back.paste(window, ((size[0] - window.width) // 2, 50), corners); return back
for name in "play_chess play_wall play_studio play_calculator carla-ui carla-http x86_64 apple aarch64 stm32 esp32 riscv atmega328p your_chip".split():
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("RGB")
    if name.startswith("carla-"): picture = picture.resize((2400, 1350), Image.LANCZOS)
    if name == "play_calculator": picture = over_a_color(picture)
    if name.startswith("play_"): picture = picture.resize((900, 900 * picture.height // picture.width), Image.LANCZOS)
    if picture.size == (1600, 1600): picture = picture.resize((840, 840), Image.LANCZOS)
    picture.save(f"{sys.argv[2]}/{name}.webp", quality=88, method=6)
# not all of the apps that show a link know webp
Image.open(f"{sys.argv[1]}/carla.png").convert("RGB").resize((1920, 1080), Image.LANCZOS).save(f"{sys.argv[2]}/banner.jpg", quality=90, optimize=True, progressive=True)
Image.open(f"{sys.argv[2]}/carla.webp").resize((192, 192), Image.LANCZOS).save(f"{sys.argv[2]}/icon.png", optimize=True)
P
