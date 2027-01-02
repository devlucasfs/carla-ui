# The Qt of Windows and its compiler, for build.sh and pack.sh: from their sites, one time, to ~/.cache/carla-windows
tools=${XDG_CACHE_HOME:-$HOME/.cache}/carla-windows
fail() { echo "windows: $*" >&2; exit 1; }
bring() {   # folder, address, sha256, how many folders of the file to skip
    [ -d "$tools/$1" ] && return
    mkdir -p "$tools"
    echo "getting $1"
    curl -fsSL --retry 2 -o "$tools/$1.part" "$2" || fail "couldn't get $2"
    [ "$(sha256sum "$tools/$1.part" | cut -d' ' -f1)" = "$3" ] || { rm -f "$tools/$1.part"; fail "$1 isn't what it should be"; }
    rm -rf "$tools/$1.new"; mkdir "$tools/$1.new"
    case $2 in
        *.7z|*.nupkg) if command -v 7z > /dev/null; then 7z x -y -o"$tools/$1.new" "$tools/$1.part" > /dev/null
              elif command -v bsdtar > /dev/null; then bsdtar -xf "$tools/$1.part" -C "$tools/$1.new"
              elif [ -x /c/Windows/System32/tar.exe ]; then (cd "$tools/$1.new" && /c/Windows/System32/tar.exe -xf "../$1.part")
              else fail "7z or bsdtar has to be installed, to open the Qt of Windows"; fi ;;
        *) tar -xf "$tools/$1.part" -C "$tools/$1.new" --strip-components=1 ;;
    esac
    mv "$tools/$1.new" "$tools/$1"; rm "$tools/$1.part"
}
qt() { bring qt-6.8.3 "https://download.qt.io/online/qtsdkrepository/windows_x86/desktop/qt6_683/qt6_683/qt.qt6.683.win64_llvm_mingw/6.8.3-202503201308qtbase-Windows-Windows_11_23H2-Clang-Windows-Windows_11_23H2-X86_64.7z" c26bf42dbc7264279e8cd02aae6da2119e21647dc5d25fdbf18436b87889a060; }
compiler() { bring llvm-mingw https://github.com/mstorsjo/llvm-mingw/releases/download/20261215/llvm-mingw-20261215-ucrt-ubuntu-22.04-x86_64.tar.xz 7f4e94c4c3a22644d55d161c15c3c0cb4aae2373a83af87e460bb8c0af7058be; }
# The Chromium of Edge, for a WebView: how to call it, and the small DLL that finds the one of Windows
webview2() { bring webview2 https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4443.33/microsoft.web.webview2.1.0.4443.33.nupkg a570cb0767db31c525040c4f889aa32cedbd71ff92d5fc2e0e98b85f9530d44b; }
