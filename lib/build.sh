#!/usr/bin/env bash
# Builds the bridge: a C++ compiler and Qt 6 (qt6-base, with its Network), and qt6-webengine for the WebView. The result goes to lib-binaries, and to libs for the example.
set -euo pipefail
cd "$(dirname "$0")/.."
name=libcarla-ui-$(uname -m)-linux.so
mkdir -p lib-binaries libs
g++ -std=c++20 -O2 -Wall -Wextra -fPIC -shared -fvisibility-inlines-hidden $(pkg-config --cflags Qt6Widgets Qt6Network) lib/ui.cpp -o "lib-binaries/$name" $(pkg-config --libs Qt6Widgets Qt6Network)
strip --strip-unneeded "lib-binaries/$name"
install -m 755 "lib-binaries/$name" libs/libcarla-ui.so
if pkg-config --exists Qt6WebEngineWidgets; then
    web=libcarla-ui-web-$(uname -m)-linux.so
    g++ -std=c++20 -O2 -Wall -Wextra -fPIC -shared $(pkg-config --cflags Qt6WebEngineWidgets) lib/web.cpp -o "lib-binaries/$web" $(pkg-config --libs Qt6WebEngineWidgets)
    strip --strip-unneeded "lib-binaries/$web"
    install -m 755 "lib-binaries/$web" libs/libcarla-ui-web.so
else echo "No qt6-webengine: the WebView will only show a text"; fi
