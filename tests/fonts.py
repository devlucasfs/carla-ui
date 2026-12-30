#!/usr/bin/env python3
"""python3 fonts.py <program of tests/fonts>: with the internet, and then without it, from what stayed in the cache"""
import os, shutil, socket, subprocess, sys, tempfile
program = os.path.abspath(sys.argv[1]); bad = 0
try: socket.create_connection(("fonts.googleapis.com", 443), 5).close()
except OSError: print("no internet: the fonts of Google weren't tested"); sys.exit(0)
def check(what, right):
    global bad
    if not right: bad += 1; print("FAIL  fonts:", what)
with tempfile.TemporaryDirectory() as room:
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_FORCE_STDERR_LOGGING="1", XDG_CACHE_HOME=room)
    alone = ["unshare", "-rn"] if shutil.which("unshare") and subprocess.run(["unshare", "-rn", "true"], capture_output=True).returncode == 0 else None
    def run(how=()):
        got = subprocess.run([*how, program], cwd=room, env=env, capture_output=True, text=True, timeout=40)
        with open(room + "/fonts.png", "rb") as picture: return got.returncode, got.stdout.strip(), picture.read(), got.stderr
    if alone:
        code, said, empty, _ = run(alone); check("without internet it still opens: " + said, code == 0 and said == "none icons")
    code, said, full, wrong = run(); check("they come: " + said + wrong, code == 0 and said == "font icons")
    check("what isn't the name of a font", "isn't the name of a font" in wrong); check("a font that nobody has", "Xyzzy Does Not Exist didn't come" in wrong)
    check("an icon that Google doesn't have", "no icon `this_is_no_icon`" in wrong)
    kept = sorted(os.listdir(room + "/carla-ui/fonts")); check("they stay: " + " ".join(kept), "PressStart2P-400.ttf" in kept and "MaterialSymbolsSharp-0.ttf" in kept and "MaterialSymbolsSharp-1.ttf" in kept and not any("Xyzzy" in k or "etc" in k for k in kept))
    if alone:
        code, said, again, _ = run(alone); check("from the cache: " + said, code == 0 and said == "font icons"); check("the same picture", again == full); check("not the one with no fonts", empty != full)
    if len(sys.argv) > 2: open(sys.argv[2], "wb").write(full)
print("fonts:", "all right" if not bad else f"{bad} wrong"); sys.exit(bad)
