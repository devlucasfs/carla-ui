#!/usr/bin/env python3
"""How much memory, and how many processes and threads, the browser has in each second: browser_memory.py program"""
import http.server, os, subprocess, sys, tempfile, threading, time

# Some parts, some objects, a canvas and a timer, as an ordinary page
HEAVY = """<title>Heavy</title><canvas width=1500 height=1000></canvas><script>document.querySelector('canvas').getContext('2d').fillRect(0, 0, 999, 999);
for (let i = 0; i < 6000; i++) { const e = document.createElement('div'); e.textContent = 'line ' + i; e.style.padding = '2px'; document.body.append(e); }
window.kept = []; for (let i = 0; i < 300000; i++) kept.push({ i, name: 'object ' + i }); for (let i = 0; i < 300000; i++) ({ i, name: 'gone ' + i }); let n = 0; setInterval(() => { for (let i = 0; i < 2e6; i++) n += i; }, 50);</script>"""
class Pages(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.send_header("content-type", "text/html"); self.end_headers(); self.wfile.write((HEAVY if "heavy" in self.path else "<title>Light</title>").encode())
    def log_message(self, *_): pass
server = http.server.ThreadingHTTPServer(("0.0.0.0", 8391), Pages)
threading.Thread(target=server.serve_forever, daemon=True).start()

def family(top):
    parents = {}
    for name in os.listdir("/proc"):
        if name.isdigit():
            try: parents[int(name)] = int(open(f"/proc/{name}/stat").read().rsplit(")", 1)[1].split()[1])
            except OSError: pass
    all = [top]
    for one in all: all += [child for child, parent in parents.items() if parent == one]
    return all
def measure(top):
    memory = own = threads = pages = ticks = 0
    for one in family(top):
        try:
            part = int(next(line for line in open(f"/proc/{one}/smaps_rollup") if line.startswith("Pss:")).split()[1]) // 1024
            stat = open(f"/proc/{one}/stat").read().rsplit(")", 1)[1].split()
            line = open(f"/proc/{one}/cmdline").read()
        except (OSError, StopIteration): continue
        memory += part; threads += int(stat[17]); ticks += int(stat[11]) + int(stat[12]); pages += "--type=renderer" in line
        if one == top: own = part
    return memory, own, pages, threads, ticks

with tempfile.TemporaryDirectory() as folder:
    env = {**os.environ, "XDG_DATA_HOME": folder, "XDG_CACHE_HOME": folder + "/cache", "QT_QPA_PLATFORM": "offscreen", "QT_LOGGING_RULES": "*.warning=false", "QTWEBENGINE_CHROMIUM_FLAGS": "--disable-gpu " + " ".join(sys.argv[2:])}
    program = subprocess.Popen([os.path.abspath(sys.argv[1])], env=env, cwd=folder)
    print("second  MB  of them in the program  renderers  threads  CPU %"); last = 0; start = time.time()
    for second in range(1, 60):
        time.sleep(1)
        if program.poll() is not None: break
        memory, own, pages, threads, ticks = measure(program.pid)
        print(f"{second:4} {memory:6} {own:6} {pages:3} {threads:5} {max(0, ticks - last):4}"); last = ticks
    program.kill()
