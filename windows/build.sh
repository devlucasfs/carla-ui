#!/usr/bin/env bash
# Builds the bridge of Windows, in Linux: lib-binaries/libcarla-ui-x86_64-windows.dll. Only for who changes lib/ui.cpp
set -euo pipefail
cd "$(dirname "$0")/.."
. windows/get.sh
qt; compiler
q=$tools/qt-6.8.3 l=$tools/llvm-mingw
mkdir -p lib-binaries libs
# with the name that it will have: it's written inside of it, and it's the one that a program looks for
"$l/bin/x86_64-w64-mingw32-g++" -std=c++20 -O2 -Wall -Wextra -shared -Wl,-s $(printf -- '-isystem %s ' "$q"/include "$q"/include/Qt{Core,Gui,Widgets,Network}) lib/ui.cpp -o libs/libcarla-ui.dll -L"$q/lib" -lQt6Widgets -lQt6Network -lQt6Gui -lQt6Core
cp libs/libcarla-ui.dll lib-binaries/libcarla-ui-x86_64-windows.dll
