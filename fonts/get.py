#!/usr/bin/env python3
"""Fonts and icons of Google that go with your app, for who has no internet when it opens:

    python3 local-packages/carla-ui/fonts/get.py Inter "Playfair Display" --icons rounded

They stay in the folder `fonts` of your project. In the desktop, a `fonts` next to the program, or in the folder where it was
opened, is used by itself; windows/pack.sh and android/build.sh take it too. For the web, after `carla build -t wasm64-web`:

    python3 local-packages/carla-ui/fonts/get.py --page target/wasm64-web/native-bin/index.html
"""
import argparse, base64, os, re, sys, urllib.parse, urllib.request

BROWSER = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
MARK = '<style id="carla-fonts"'

def fail(why): sys.exit(f"fonts: {why}")
def ask(url, browser=False):
    if not url.startswith("https://") and not re.match(r"http://(127\.0\.0\.1|localhost)[:/]", url): fail(f"{url} isn't https")
    try: return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": BROWSER if browser else "curl/8"}), timeout=60).read()
    except OSError as why: fail(f"couldn't get {url}: {why}")
def key_of(family): return re.sub(r"[^A-Za-z0-9]", "", family)
def blocks(css):
    for subset, body in re.findall(r"(?:/\*\s*([\w\-\[\]]+)\s*\*/\s*)?@font-face\s*\{(.*?)\}", css, re.S):
        get = lambda name, other="": (re.search(name + r":\s*([^;]+);", body) or [0, other])[1].strip()
        yield subset, get("font-style", "normal"), get("font-weight", "400"), get("unicode-range"), re.search(r"url\(([^)]+)\)", body)[1].strip("'\"")

def bring(folder, family, desktop, web, subsets):
    """`desktop` and `web` are the addresses of the CSS: a file for each weight, and the small ones of a browser"""
    key = key_of(family); os.makedirs(folder, exist_ok=True); size = 0
    def save(name, data):
        nonlocal size
        size += len(data)
        with open(os.path.join(folder, name), "wb") as f: f.write(data)
    for i, (_, style, weight, _, url) in enumerate(b for address in desktop for b in blocks(ask(address).decode())):
        save(f"{key}-{i if len(desktop) > 1 else weight}{'i' if style == 'italic' else ''}.ttf", ask(url))
    faces = {}
    for subset, style, weight, area, url in blocks(ask(web, True).decode()):
        if subset and subsets and subset not in subsets and subset != "fallback": continue
        faces.setdefault((url, style, area), []).extend(int(w) for w in weight.split())
    if not faces: fail(f"`{family}` has none of the subsets {', '.join(subsets)}")
    css = []
    for i, ((url, style, area), weights) in enumerate(faces.items()):
        save(f"{key}-{i}.woff2", ask(url))
        low, high = min(weights), max(weights)
        css.append(f"@font-face {{ font-family: '{family}'; font-style: {style}; font-weight: {low if low == high else f'{low} {high}'}; font-display: block; "
                   f"src: url({key}-{i}.woff2) format('woff2');{f' unicode-range: {area};' if area else ''} }}")
    save(f"{key}.css", "\n".join(css).encode())
    print(f"{family}: {size // 1024} KB in {folder}")

def embed(folder, page):
    if not os.path.isfile(page): fail(f"there is no {page}: build it first, with `carla build -t wasm64-web`")
    sheets = sorted(f for f in os.listdir(folder) if f.endswith(".css")) if os.path.isdir(folder) else []
    if not sheets: fail(f"there are no fonts in {folder}")
    text = open(page, encoding="utf-8").read(); css = []; families = []
    for name in sheets:
        sheet = open(os.path.join(folder, name), encoding="utf-8").read()
        families += sorted(set(re.findall(r"font-family: '([^']+)'", sheet)) - set(families))
        css.append(re.sub(r"url\(([\w.\-]+)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode(open(os.path.join(folder, m[1]), "rb").read()).decode() + ")", sheet))
    if MARK in text: at = text.index(MARK); text = text[:at] + text[text.index("</style>", at) + 8:]          # the ones of before
    at = text.find("</head>"); at = at if at >= 0 else text.find("<body"); at = max(at, 0)
    new = f'{MARK} data-families="{"|".join(families)}">' + "\n".join(css) + "</style>"
    if at == 0: at = re.match(r"\s*(<!doctype[^>]*>)?", text, re.I).end()
    open(page, "w", encoding="utf-8").write(text[:at] + new + text[at:])
    print(f"{page}: {', '.join(families)} ({len(new) // 1024} KB)")

if __name__ == "__main__":
    of = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    of.add_argument("family", nargs="*", help='as it is in fonts.google.com: "Playfair Display"')
    of.add_argument("--icons", choices=["outlined", "rounded", "sharp"], help="all the icons, in one of their shapes")
    of.add_argument("--weights", default="400,500,600,700"); of.add_argument("--no-italic", action="store_true")
    of.add_argument("--subsets", default="latin,latin-ext", help='only for the web: "latin,cyrillic", or "" for all of them')
    of.add_argument("--dir", default="fonts"); of.add_argument("--page", help="puts the ones of the folder inside of an index.html")
    of.add_argument("--from", dest="base", default="https://fonts.googleapis.com")
    a = of.parse_args()
    if not (a.family or a.icons or a.page): of.error("which one?")
    if not re.fullmatch(r"[1-9]00(,[1-9]00)*", a.weights): fail("--weights is like 400,700")
    for family in a.family:
        if not re.fullmatch(r"[A-Za-z0-9 ]+", family): fail(f"`{family}` isn't the name of a font")
        all_ = a.weights + ("" if a.no_italic else "," + ",".join(w + "italic" for w in a.weights.split(",")))
        url = f"{a.base}/css?family={urllib.parse.quote_plus(family)}:{all_}"
        bring(a.dir, family, [url], url, [s for s in a.subsets.split(",") if s])
    if a.icons:
        shape = a.icons.capitalize(); url = f"{a.base}/css2?family=Material+Symbols+{shape}:opsz,wght,FILL,GRAD@24,400,%s,0"
        bring(a.dir, f"Material Symbols {shape}", [url % 0, url % 1], url % "0..1", [])
    if a.page: embed(a.dir, a.page)
