#!/usr/bin/env bash
# A folder, and a .zip, with a program of carla-ui and all that it needs in Windows: who gets it opens the .exe, and that's it.
#
#     carla build -t x86_64-windows && ./local-packages/carla-ui/windows/pack.sh --name "My app"
#
#   --exe FILE   the program (target/x86_64-windows/native-bin/bin.exe)
#   --out DIR    where the folder goes (target)
#   --web        for an app with a `WebView`: the Chromium of Edge, that Windows already has, shows its pages
#   --console    keeps the black window, with what the program writes
#
# It runs in Linux, and in Windows with Git Bash. The first time it gets the Qt of its site (20 MB).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
. "$here/get.sh"
exe=target/x86_64-windows/native-bin/bin.exe name=App out=target console= web=
while [ $# -gt 0 ]; do case $1 in
    --exe|--name|--out) [ $# -gt 1 ] || fail "$1 needs a value"; printf -v "${1#--}" %s "$2"; shift 2 ;;
    --console) console=1; shift ;;
    --web) web=1; shift ;;
    -h|--help) sed -n '2,11s/^# \{0,1\}//p' "$0"; exit ;;
    *) fail "unknown option $1" ;;
esac; done
[ -f "$exe" ] || fail "there is no $exe: build it first, with \`carla build -t x86_64-windows\`"
case $name in ''|.*|*[/\\:*?\"\<\>\|]*) fail "\`$name\` can't be the name of a file in Windows" ;; esac
qt
q=$tools/qt-6.8.3 to=$out/$name
bridge=libs/libcarla-ui.dll; [ -f "$bridge" ] || bridge=$here/../lib-binaries/libcarla-ui-x86_64-windows.dll
rm -rf "$to.new"; mkdir -p "$to.new"/{platforms,styles,imageformats,tls}
cp "$exe" "$to.new/$name.exe"
cp "$bridge" "$to.new/libcarla-ui.dll"
cp "$here"/runtime/*.dll "$q"/bin/Qt6{Core,Gui,Widgets,Network}.dll "$to.new/"
cp "$q/plugins/platforms/qwindows.dll" "$to.new/platforms/"
cp "$q"/plugins/styles/*.dll "$to.new/styles/"; cp "$q"/plugins/imageformats/*.dll "$to.new/imageformats/"
cp "$q/plugins/tls/qschannelbackend.dll" "$to.new/tls/"            # to get a font of Google
if compgen -G "fonts/*.ttf" > /dev/null; then mkdir "$to.new/fonts"; cp fonts/*.ttf "$to.new/fonts/"; fi      # the ones of fonts/get.py
if [ -z "$console" ]; then      # the subsystem of the .exe: 2 has a window, and 3 a console
    at=$(od -An -tu4 -j60 -N4 "$to.new/$name.exe"); at=$((at + 92))
    [ "$(od -An -tu2 -j$at -N2 "$to.new/$name.exe" | tr -d ' ')" = 3 ] && printf '\002' | dd of="$to.new/$name.exe" bs=1 seek=$at conv=notrunc status=none
fi
cat > "$to.new/THIRD-PARTY.txt" <<T
This app uses Qt 6.8.3 (Qt6*.dll and its plugins), under the LGPL 3: https://doc.qt.io/qt-6/lgpl.html
They are files apart, that can be changed for others of the same version. The source is in https://download.qt.io/official_releases/qt/6.8/6.8.3
libc++.dll and libunwind.dll are of LLVM, under the Apache License 2.0 with LLVM Exceptions: https://llvm.org/LICENSE.txt
T
if [ -n "$web" ]; then
    webview2
    cp "$here/../lib-binaries/libcarla-ui-web-x86_64-windows.dll" "$to.new/carla-ui-web.dll"
    cp "$tools/webview2/build/native/x64/WebView2Loader.dll" "$to.new/"
    { printf '\nWebView2Loader.dll is of Microsoft:\n'; cat "$tools/webview2/LICENSE.txt"; } >> "$to.new/THIRD-PARTY.txt"
fi
rm -rf "$to"; mv "$to.new" "$to"
if command -v 7z > /dev/null; then (cd "$out" && rm -f "$name.zip" && 7z a -tzip "$name.zip" "$name" > /dev/null)
elif command -v zip > /dev/null; then (cd "$out" && rm -f "$name.zip" && zip -qr "$name.zip" "$name")
else echo "no 7z and no zip: only the folder was made"; fi
echo "$to ($(du -sh "$to" | cut -f1))$([ -f "$to.zip" ] && echo ", $to.zip ($(du -h "$to.zip" | cut -f1))")"
