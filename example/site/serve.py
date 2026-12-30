#!/usr/bin/env python3
"""Shows the page in this computer: ./serve.py [port] [folder]. The addresses of the docs, /docs/..., are the same page, as in Vercel."""
import http.server, os, sys
from functools import partial

class Page(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        clean = path.split("?")[0].split("#")[0]
        return super().translate_path("/index.html" if clean == "/docs" or clean.startswith("/docs/") else path)
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache"); super().end_headers()
    def log_message(self, *_): pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
folder = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../target/site")
print(f"http://localhost:{port}", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(Page, directory=folder)).serve_forever()
