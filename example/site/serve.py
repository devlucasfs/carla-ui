#!/usr/bin/env python3
"""Shows the page in this computer: ./serve.py [port] [folder]. An address without a dot, as /docs/carla, is the same page, as in Vercel. The page that is open
reloads by itself after each build.sh."""
import http.server, io, os, sys, time
from functools import partial

RELOAD = b"""<script>{ let was; setInterval(async () => { try { const now = await (await fetch("/-/build")).text(); if (now && was && now !== was) location.reload(); if (now) was = now; } catch {} }, 1000); }</script>"""

class Page(http.server.SimpleHTTPRequestHandler):
    # When the last build was. Nothing while it is still writing
    def built(self):
        last = max(os.path.getmtime(os.path.join(self.directory, one)) for one in ("index.html", "apps/charts.html") if os.path.exists(os.path.join(self.directory, one)))
        return str(last) if time.time() - last > 2 else ""
    def send_head(self):
        path = self.translate_path(self.path); build = self.path == "/-/build"
        if not build and os.path.abspath(path) != os.path.abspath(os.path.join(self.directory, "index.html")): return super().send_head()
        body = self.built().encode() if build else open(path, "rb").read() + RELOAD
        self.send_response(200); self.send_header("Content-Type", "text/plain" if build else "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers()
        return io.BytesIO(body)
    def translate_path(self, path):
        clean = path.split("?")[0].split("#")[0]
        return super().translate_path("/index.html" if "." not in clean else path)
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache"); super().end_headers()
    def log_message(self, *_): pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
folder = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../target/site")
print(f"http://localhost:{port}", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(Page, directory=folder)).serve_forever()
