#!/usr/bin/env bash
# libs/carla-ui.js, from ui.js, ui.css and the icons of ../ui.cpp. It needs nothing else.
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p lib-binaries libs
python3 - <<'P'
import json, re
code = open("lib/web/ui.js").read()
icons = dict(re.findall(r'\{ "(\w+)", "([^"]+)" \}', open("lib/ui.cpp").read()))
assert len(icons) > 30, "the icons of lib/ui.cpp aren't where they were"
for mark, value in ('/*ICONS*/{}', icons), ('/*CSS*/""', open("lib/web/ui.css").read()):
    assert code.count(mark) == 1
    code = code.replace(mark, json.dumps(value))
for place in "lib-binaries/carla-ui-web.js", "libs/carla-ui.js": open(place, "w").write(code)
P
