#!/usr/bin/env bash
# An .apk from the page of a program of carla-ui:
#
#     carla build -t wasm64-web && path/to/carla-ui/android/build.sh --name "My app" --id com.me.app
#
#   --page FILE      the page (target/wasm64-web/native-bin/index.html)
#   --out FILE       the app (target/<name>.apk)
#   --version 1.2    --code 3     what the store and the phone compare: `code` has to go up
#   --icon FILE      a .png, square
#   --internet       the app reads from the web: with a `WebView`, or an image of an address
#   --keys FILE.p12  who signs it, with the password in CARLA_KEY_PASSWORD. Without it, a key made for this machine
#
# It needs Java and curl. There is no need for the SDK of Android: the tools are the ones of Google and of Robolectric, that
# come one time (100 MB) to ~/.cache/carla-android. The phone needs Android 7 and a WebView from 133 on.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
page=target/wasm64-web/native-bin/index.html name=Carla id= out= version=1.0 code=1 icon= internet= keys=
fail() { echo "android: $*" >&2; exit 1; }
while [ $# -gt 0 ]; do case $1 in
    --page|--name|--id|--out|--version|--code|--icon|--keys) [ $# -gt 1 ] || fail "$1 needs a value"; printf -v "${1#--}" %s "$2"; shift 2 ;;
    --internet) internet=1; shift ;;
    -h|--help) sed -n '2,17s/^# \{0,1\}//p' "$0"; exit ;;
    *) fail "unknown option $1" ;;
esac; done
[ -f "$page" ] || fail "there is no $page: build it first, with \`carla build -t wasm64-web\`"
[ -z "$icon" ] || [ -f "$icon" ] || fail "there is no $icon"
[ -n "$id" ] || id=dev.carla.$(printf %s "$name" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9' | sed 's/^[0-9]*//')
[[ $id =~ ^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$ ]] || fail "\`$id\` can't be the id of an app: it is like com.me.app"
[[ $code =~ ^[1-9][0-9]*$ ]] || fail "--code is a whole number, from 1 on"
for tool in java javac keytool curl unzip; do command -v $tool > /dev/null || fail "$tool isn't installed"; done
[ -n "$out" ] || { mkdir -p target; out=target/$(printf %s "$name" | tr -c 'a-zA-Z0-9\n._-' _).apk; }

# ---------------------------------------------------------------- the tools
tools=${XDG_CACHE_HOME:-$HOME/.cache}/carla-android
mkdir -p "$tools"
google=https://dl.google.com/android/maven2/com/android/tools central=https://repo1.maven.org/maven2
bring() {   # name, address, sha256
    [ -f "$tools/$1" ] && return
    echo "getting $1"
    curl -fsSL --retry 2 -o "$tools/$1.part" "$2" || fail "couldn't get $2"
    [ "$(sha256sum "$tools/$1.part" | cut -d' ' -f1)" = "$3" ] || { rm -f "$tools/$1.part"; fail "$1 isn't what it should be"; }
    mv "$tools/$1.part" "$tools/$1"
}
bring android.jar $central/org/robolectric/android-all/7.0.0_r1-robolectric-r1/android-all-7.0.0_r1-robolectric-r1.jar 567bfa3cd3a8c9c5ca736bd86b3f90ff4d6a7ba333b9cfea6ff7d81924f90ce9
bring aapt2.jar $google/build/aapt2/8.13.2-14304508/aapt2-8.13.2-14304508-linux.jar 839609d6d776d6dd60a02aa577d97193ce3e650cf1deaabf062321e23bbd6bf6
bring r8.jar $google/r8/8.13.25/r8-8.13.25.jar 0d4f2f68c4fcbc9434eff122f41feb6fb1d98efd2faa530cec1abacab1cea03d
bring apksig.jar $google/build/apksig/8.13.2/apksig-8.13.2.jar c070ed1394629d74641aa0906f60b2ffa1ee77e6366a1f93437f59717b1aeb89
[ -x "$tools/aapt2" ] || { unzip -qo "$tools/aapt2.jar" aapt2 -d "$tools"; chmod +x "$tools/aapt2"; }

# ---------------------------------------------------------------- the app
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{res/drawable,assets,classes,dex,sign}
cp "$page" "$work/assets/index.html"
# the ones of fonts/get.py: without --internet, there is no other way for them to come
if compgen -G "fonts/*.css" > /dev/null; then python3 "$here/../fonts/get.py" --page "$work/assets/index.html" > /dev/null; fi
if [ -n "$icon" ]; then mkdir -p "$work/res/drawable-nodpi"; rmdir "$work/res/drawable"; cp "$icon" "$work/res/drawable-nodpi/icon.png"; else cp "$here/icon.xml" "$work/res/drawable/icon.xml"; fi
NAME=$name ID=$id VERSION=$version CODE=$code INTERNET=$internet python3 - "$here/AndroidManifest.xml" "$work/AndroidManifest.xml" <<'P'
import os, sys
from xml.sax.saxutils import escape
text = open(sys.argv[1]).read()
label = os.environ["NAME"].replace("\\", "\\\\").replace("'", "\\'")
if label[:1] in "@?": label = "\\" + label        # it would be a resource
for mark, value in ("@ID@", os.environ["ID"]), ("@CODE@", os.environ["CODE"]), ("@VERSION@", os.environ["VERSION"]), ("@LABEL@", label):
    text = text.replace(mark, escape(value, {'"': "&quot;"}))
if os.environ["INTERNET"]: text = text.replace("<!--INTERNET-->", '<uses-permission android:name="android.permission.INTERNET" />')
open(sys.argv[2], "w").write(text)
P
"$tools/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$tools/aapt2" link -I "$tools/android.jar" --manifest "$work/AndroidManifest.xml" -A "$work/assets" -o "$work/app.apk" "$work/res.zip"
# android.jar has no java.lang: it comes from this Java
jdk=$(java -XshowSettings:properties -version 2>&1 | sed -n "s/^ *java.home = //p")
javac -nowarn -Xlint:-options --release 8 -classpath "$tools/android.jar" -d "$work/classes" "$here/App.java"
find "$work/classes" -name '*.class' -print0 | xargs -0 java -cp "$tools/r8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib "$jdk" --lib "$tools/android.jar" --output "$work/dex"
python3 - "$work/app.apk" "$work/dex/classes.dex" <<'P'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "a", zipfile.ZIP_DEFLATED) as z: z.write(sys.argv[2], "classes.dex")
P
if [ -z "$keys" ]; then
    # An update has to be signed by the same key, so it stays. It isn't for a store
    keys=$tools/debug.p12; export CARLA_KEY_PASSWORD=carla-debug
    [ -f "$keys" ] || (umask 077; keytool -genkeypair -keystore "$keys" -storetype PKCS12 -storepass "$CARLA_KEY_PASSWORD" -alias carla -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Carla debug" 2> /dev/null)
else : "${CARLA_KEY_PASSWORD:?the password of $keys goes in CARLA_KEY_PASSWORD}"; export CARLA_KEY_PASSWORD; fi
javac -cp "$tools/apksig.jar" -d "$work/sign" "$here/Sign.java"
java -cp "$tools/apksig.jar:$work/sign" Sign "$work/app.apk" "$out" "$keys"
echo "$out ($(($(stat -c%s "$out") / 1024)) KB): $id $version"
