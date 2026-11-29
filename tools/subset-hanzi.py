#!/usr/bin/env python3
"""Rebuild assets/fonts/hanzi-subset.woff2 — the Chinese heading font.

The Chinese headings use a tiny subset of Noto Serif SC Bold that contains
only the characters in the headings. After changing any "*.title" string in
assets/js/i18n/zh.js, run:

    pip3 install fonttools brotli
    python3 tools/subset-hanzi.py /path/to/NotoSerifSC-Bold.otf

Noto Serif SC is free: https://fonts.google.com/noto/specimen/Noto+Serif+SC
(For a .ttc collection, add --font-number=N for the SC face.)
"""
import re, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
zh = (root / "assets/js/i18n/zh.js").read_text(encoding="utf-8")
titles = re.findall(r'"[a-z.]*title[a-z.]*":\s*"([^"]*)"', zh)
chars = sorted({c for t in titles for c in t if ord(c) > 0x2E80})
text = "".join(chars) + "，。：？！「」"
print(f"{len(chars)} characters: {''.join(chars)}")

if len(sys.argv) < 2:
    sys.exit("Pass the path to Noto Serif SC Bold (see the note at the top).")
subprocess.run([
    "pyftsubset", sys.argv[1], *sys.argv[2:],
    f"--text={text}", "--flavor=woff2", "--layout-features=*",
    f"--output-file={root / 'assets/fonts/hanzi-subset.woff2'}",
], check=True)
print("Wrote assets/fonts/hanzi-subset.woff2")
