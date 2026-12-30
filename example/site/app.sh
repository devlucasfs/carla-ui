# For build.sh and art/build.sh: `build_app <code> <page.html>` makes a page of one program, in a project of its own. The
# other files of its folder that it imports go with it
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
build_app() {
    local own; own=$(mktemp -d); mkdir -p "$own"/{src,core,libs}
    cp "$root/Sake" "$root/target.eva" "$own"; cp "$root/core/constexpr.lua" "$own/core"
    cp "$root/include.h.crl" "$own/libs/carla-ui.h.crl"; cp "$root/libs/carla-ui.js" "$own/libs"
    local one; for one in "$1" $(sed -n 's#^\.\.@import("\./\([a-z_]*\.crl\)");#\1#p' "$1"); do
        [ -f "$one" ] || one=$(dirname "$1")/$one
        sed -E 's#"\./(libs/carla-ui|(\.\./)+include)\.h\.crl"#"./../libs/carla-ui.h.crl"#' "$one" > "$own/src/$( [ "$one" = "$1" ] && echo main.crl || basename "$one" )"
    done
    (cd "$own" && "${CARLA:-carla}" build -t wasm64-web -m src/main.crl > build.log 2>&1) || true
    local made=$own/target/wasm64-web/native-bin/index.html done=0
    if [ -f "$made" ]; then cp -f "$made" "$2"; else cat "$own/build.log"; done=1; fi
    rm -rf "$own"
    return $done
}
wait_all() { local bad=0 one; for one in $(jobs -p); do wait "$one" || bad=1; done; return $bad; }
