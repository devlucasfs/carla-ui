#!/usr/bin/env python3
"""Runs the test of the browser with some pages of this machine, and with a folder of its own for what it keeps: browser.py program"""
import http.server, os, subprocess, sys, tempfile, threading

PAGES = {
    "/one": "<title>One</title><h1>One</h1><p>a word, another word and a WORD <a href=/two>two</a>",
    "/two": "<title>Two</title><h1>Two</h1>",
    "/bad": "<title>Bad</title><script>const w = open('/two'); let said = w ? 'opened' : 'nothing'; document.title = 'Bad: ' + said</script>",
}
class Pages(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        page = PAGES.get(self.path)
        self.send_response(200 if page else 404); self.send_header("content-type", "text/html; charset=utf-8"); self.end_headers()
        self.wfile.write((page or "no").encode())
    def log_message(self, *_): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 8391), Pages)
threading.Thread(target=server.serve_forever, daemon=True).start()
with tempfile.TemporaryDirectory() as folder:
    env = {**os.environ, "XDG_DATA_HOME": folder, "XDG_CACHE_HOME": folder + "/cache", "QT_QPA_PLATFORM": "offscreen", "QT_LOGGING_RULES": "*.warning=false",
           # without a screen, the GPU ends the program
           "QTWEBENGINE_CHROMIUM_FLAGS": "--disable-gpu"}
    sys.exit(subprocess.run([os.path.abspath(sys.argv[1])], env=env, timeout=80, cwd=sys.argv[2] if len(sys.argv) > 2 else folder).returncode)
