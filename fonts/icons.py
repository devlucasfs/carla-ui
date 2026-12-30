#!/usr/bin/env python3
"""Writes the names of all the icons of Google in ../include.h.crl: python3 fonts/icons.py. Only when Google has new ones.
The ones of lib/ui.cpp keep their names, and GOOGLE there says which one of Google is the same."""
import os, re, sys, urllib.request

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
LIST = "https://raw.githubusercontent.com/google/material-design-icons/master/variablefont/MaterialSymbolsOutlined%5BFILL,GRAD,opsz,wght%5D.codepoints"
WORDS = {"repeat", "switch", "return", "while", "for", "if", "else", "case", "default", "break", "continue", "defer", "extend", "using", "let", "const", "extern"}

google = dict(line.split() for line in urllib.request.urlopen(LIST, timeout=30).read().decode().splitlines())
bridge = open("lib/ui.cpp").read()
own = re.findall(r'\{ "(\w+)", "[^"]+" \}', bridge[bridge.index("ICONS[][2]"):bridge.index("GOOGLE[][2]")])
same = dict(re.findall(r'\{ "(\w+)", "([^"]+)" \}', bridge[bridge.index("GOOGLE[][2]"):bridge.index("struct Glyphs")]))
for name in own:
    if same.get(name, name) not in google: sys.exit(f"`{same.get(name, name)}`, for `{name}`, isn't an icon of Google")
if len(google) < 4000: sys.exit("the list of Google isn't what it was")

names, times = list(own), {}
for name, code in google.items():
    if name in own and name not in same: continue           # the same thing with the same name
    again = times[code] = times.get(code, -1) + 1            # a few have two names, and an `enum` wants two values
    shown = ("_" if name[0].isdigit() else "") + name + ("_" if name in own or name in WORDS else "")
    names.append(f"{shown} = {int(code, 16) + again * 0x1000000:#x}")
lines, line = [], "   "
for i, name in enumerate(names):
    part = f" {name}" + ("," if i < len(names) - 1 else "")
    if len(line) + len(part) > 178: lines.append(line); line = "   "
    line += part
text = open("include.h.crl").read()
start = text.index("using IconName = enum"); end = text.index("};", start)
open("include.h.crl", "w").write(text[:start] + "using IconName = enum {\n" + "\n".join(lines + [line]) + "\n" + text[end:])
print(len(own), "of the library and", len(names) - len(own), "of Google")
