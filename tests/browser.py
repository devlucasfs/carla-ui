#!/usr/bin/env python3
"""Runs the test of the browser with some pages of this machine, and with a folder of its own for what it keeps: browser.py program"""
import base64, http.server, os, subprocess, sys, tempfile, threading

# A red square of 2 x 2
ICON = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP4z8AARAwQCgAf7gP9i18U1AAAAABJRU5ErkJggg==")
FILES = { "/icon.png": ("image/png", ICON), "/banner.js": ("text/javascript", b"document.title = 'Ads: it came'"), "/file.bin": ("application/octet-stream", b"some bytes") }
PAGES = {
    "/icon": "<title>Icon</title><link rel=icon href=/icon.png>",
    "/ads": "<title>Ads: no</title><div class=ad-box>an ad</div><script src=/banner.js></script>",
    "/beat": "<title>Beat</title><input><script>window.kept = 1; setInterval(() => fetch('/tick'), 50)</script>",
    "/late": "<title>Late</title><p></p><script>setTimeout(() => document.querySelector('p').textContent = 'this came later', 300)</script>",
    "/one": "<title>One</title><h1>One</h1><p>a word, another word and a WORD <a href=/two>two</a>",
    "/two": "<title>Two</title><h1>Two</h1>",
    "/bad": "<title>Bad</title><script>const w = open('/two'); let said = w ? 'opened' : 'nothing'; document.title = 'Bad: ' + said</script>",
}
ticks = 0
class Pages(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path in FILES:
            kind, data = FILES[self.path]
            self.send_response(200); self.send_header("content-type", kind); self.end_headers(); self.wfile.write(data); return
        global ticks
        if self.path == "/tick": ticks += 1
        page = f"<title>{ticks} ticks</title>" if self.path.startswith("/ticks") else PAGES.get(self.path)
        self.send_response(200 if page else 404); self.send_header("content-type", "text/html; charset=utf-8"); self.end_headers()
        self.wfile.write((page or "no").encode())
    def log_message(self, *_): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 8391), Pages)
threading.Thread(target=server.serve_forever, daemon=True).start()
if sys.argv[1] == "--serve": threading.Event().wait()       # only the pages, for who runs the program in another place
with tempfile.TemporaryDirectory() as folder:
    env = {**os.environ, "XDG_DATA_HOME": folder, "XDG_CACHE_HOME": folder + "/cache", "QT_QPA_PLATFORM": "offscreen", "QT_LOGGING_RULES": "*.warning=false",
           # without a screen, the GPU ends the program
           "QTWEBENGINE_CHROMIUM_FLAGS": "--disable-gpu"}
    sys.exit(subprocess.run([os.path.abspath(sys.argv[1])], env=env, timeout=100, cwd=sys.argv[2] if len(sys.argv) > 2 else folder).returncode)
