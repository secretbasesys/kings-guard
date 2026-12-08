#!/usr/bin/env python3
"""v1.5.0 신규 스프라이트만 투명 웹P로 변환 (기존 assets 는 건드리지 않는다)."""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(ROOT, "assets_raw"), os.path.join(ROOT, "assets")
M = json.load(open(os.path.join(ROOT, "tools/sprites_v15.json"), encoding="utf-8"))
PX = 6

def key_magenta(im):
    im = im.convert("RGBA"); px = im.load(); W, H = im.size
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            m = min(r, b) - g
            if m > 55: px[x, y] = (0, 0, 0, 0)
            elif m > 18:
                na = int(255 * (1 - (m - 18) / 37.0))
                px[x, y] = (min(r, g + 12), g, min(b, g + 12), max(0, min(a, na)))
    return im

def frame(im):
    bb = im.split()[-1].getbbox()
    if not bb: return None
    l, t, r, b = bb; pad = 2
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.size[0], r + pad), min(im.size[1], b + pad)))

made = []
for it in M["items"]:
    src = os.path.join(RAW, it["name"] + ".png")
    if not os.path.exists(src): print("missing", it["name"]); continue
    im = key_magenta(Image.open(src)); im = frame(im)
    if im is None: print("empty", it["name"]); continue
    tw = max(8, int(round(it["w"] * PX))); th = max(8, int(round(tw * im.size[1] / im.size[0])))
    im = im.resize((tw, th), Image.LANCZOS)
    p = im.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = p[x, y]
            if a < 24: p[x, y] = (0, 0, 0, 0)
            elif min(r, b) - g > 40: p[x, y] = (g, g, g, a)
    dst = os.path.join(OUT, it["name"] + ".webp"); im.save(dst, "WEBP", lossless=True, quality=100, method=4)
    made.append((it["name"], tw, th, round(os.path.getsize(dst) / 1024, 1)))
for m in made: print("%-12s %4dx%-4d %6.1fKB" % m)
print("total KB", round(sum(x[3] for x in made), 1))
