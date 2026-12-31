#!/usr/bin/env python3
"""Are the other languages up to date? ./check.py
The docs in docs/<language>: the same pages, in the same order, with the same codes and links as the ones in English.
The page in data/<language>.txt: the same texts in all of them, and all of them are in the code."""
import re, sys
from collections import Counter
from pathlib import Path

here = Path(__file__).parent; bad = 0
def wrong(where, why): global bad; bad += 1; print(f"{where}: {why}")
def slug(title): return re.sub("[^a-z0-9]+", "-", title.lower()).strip("-")

def pages(file):
    """The address of each page, with its codes, how many lines it has of each kind, and its links"""
    found, code = [], None
    for line in file.read_text().split("\n"):
        if code is not None:
            code.append(line)
            if re.match(r"\s*```\s*$", line): found[-1][1].append("\n".join(code)); code = None
        elif re.match(r"\s*```", line): code = [line]
        elif line.startswith("# "):
            own = re.search(r"\{#(.+)\}$", line); found.append((own[1] if own else slug(line[2:]), [], Counter(), Counter()))
        elif line.strip():
            found[-1][2][re.match(r"## |- |\||", line)[0]] += 1
            found[-1][3].update(re.findall(r"\]\(([^)]*)\)", line)); found[-1][3].update(re.findall(r"^- .*\|([!-~]+)$", line))
    return found

languages = sorted(one.stem for one in (here / "data").glob("*.txt"))
for book in sorted((here / "docs").glob("*.md")):
    english = pages(book)
    for language in languages:
        file = here / "docs" / language / book.name; name = f"docs/{language}/{book.name}"
        if not file.exists(): wrong(name, "isn't there"); continue
        other = pages(file)
        if [p[0] for p in english] != [p[0] for p in other]: wrong(name, f"other pages: {set(p[0] for p in english) ^ set(p[0] for p in other) or 'in another order'}"); continue
        for a, b in zip(english, other):
            for what, x, y in zip(("codes", "lines", "links"), a[1:], b[1:]):
                if x != y: wrong(f"{name}#{a[0]}", f"other {what}")

code = "".join(one.read_text() for one in [*here.rglob("*.crl"), here / "../../include.h.crl"])
literals = {one.replace('\\"', '"') for one in re.findall(r'"((?:[^"\\\n]|\\.)*)"', code)}
texts = {}
for language in languages:
    lines = (here / "data" / f"{language}.txt").read_text().split("\n")
    texts[language] = {a: b[2:] for a, b in zip(lines, lines[1:]) if b.startswith("= ")}
    for a, b in texts[language].items():
        if a not in literals: wrong(f"data/{language}.txt", f"not in the code: {a}")
        if a.count("%") != b.count("%") or sorted(re.findall("`[^`]*`", a)) != sorted(re.findall("`[^`]*`", b)): wrong(f"data/{language}.txt", f"another % or `code`: {a}")
everything = set().union(*texts.values())
for language in languages:
    for a in everything - texts[language].keys(): wrong(f"data/{language}.txt", f"missing: {a}")
print("all right" if not bad else f"{bad} to look at"); sys.exit(bad > 0)
