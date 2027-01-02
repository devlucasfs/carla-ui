#!/usr/bin/env bash
# Builds the bridges of Windows, in Linux: lib-binaries/libcarla-ui-x86_64-windows.dll, and the one of the web. Only for who changes lib/ui.cpp, or lib/web*
set -euo pipefail
cd "$(dirname "$0")/.."
. windows/get.sh
qt; compiler; webview2
q=$tools/qt-6.8.3 l=$tools/llvm-mingw
mkdir -p lib-binaries libs
# with the name that it will have: it's written inside of it, and it's the one that a program looks for
"$l/bin/x86_64-w64-mingw32-g++" -std=c++20 -O2 "-ffile-prefix-map=$tools=." -Wall -Wextra -shared -Wl,-s $(printf -- '-isystem %s ' "$q"/include "$q"/include/Qt{Core,Gui,Widgets,Network}) lib/ui.cpp -o libs/libcarla-ui.dll -L"$q/lib" -lQt6Widgets -lQt6Network -lQt6Gui -lQt6Core
cp libs/libcarla-ui.dll lib-binaries/libcarla-ui-x86_64-windows.dll
# the name of a file of WebView2 has other letters in MinGW
inc=$(mktemp -d); trap 'rm -rf "$inc"' EXIT; echo '#include <eventtoken.h>' > "$inc/EventToken.h"
"$l/bin/x86_64-w64-mingw32-g++" -std=c++20 -O2 "-ffile-prefix-map=$tools=." -Wall -Wextra -Wno-unknown-pragmas ${TRACE:+-DTRACE} -shared -Wl,-s -isystem "$inc" -isystem "$tools/webview2/build/native/include" $(printf -- '-isystem %s ' "$q"/include "$q"/include/Qt{Core,Gui,Widgets,Network}) lib/web_windows.cpp -o lib-binaries/libcarla-ui-web-x86_64-windows.dll -L"$q/lib" -lQt6Widgets -lQt6Network -lQt6Gui -lQt6Core -lole32 -luser32 -luuid -lshlwapi
