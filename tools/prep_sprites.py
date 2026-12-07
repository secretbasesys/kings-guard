#!/usr/bin/env python3
"""생성 원본(마젠타 배경) → 투명 웹P 스프라이트.
- 마젠타 크로마키 + 가장자리 디스필
- 내용 영역 크롭
- 게임 표시 크기(아트 단위 x 6px)로 축소
- assets/{name}.webp 저장 (build.py가 인라인)
"""
import json, os
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(ROOT, "assets_raw"), os.path.join(ROOT, "assets")
M = json.load(open(os.path.join(ROOT, "tools/sprites_manifest.json"), encoding="utf-8"))
PX = 6  # 아트 단위당 기기 픽셀

os.makedirs(OUT, exist_ok=True)


def key_magenta(im):
    im = im.convert("RGBA")
    px = im.load()
    W, H = im.size
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            m = min(r, b) - g
            if m > 55:
                px[x, y] = (0, 0, 0, 0)
            elif m > 18:
                # 반투명 가장자리: 알파 살짝 남기고 마젠타 기운 제거
                na = int(255 * (1 - (m - 18) / 37.0))
                nr = min(r, g + 12)
                nb = min(b, g + 12)
                px[x, y] = (nr, g, nb, max(0, min(a, na)))
    return im


def frame(im):
    a = im.split()[-1]
    bb = a.getbbox()
    if not bb:
        return None
    l, t, r, b = bb
    pad = 2
    l = max(0, l - pad); t = max(0, t - pad)
    r = min(im.size[0], r + pad); b = min(im.size[1], b + pad)
    return im.crop((l, t, r, b))


def main():
    made = []
    for it in M["items"]:
        src = os.path.join(RAW, it["name"] + ".png")
        if not os.path.exists(src):
            print("missing", it["name"]); continue
        im = key_magenta(Image.open(src))
        im = frame(im)
        if im is None:
            print("empty", it["name"]); continue
        tw = max(8, int(round(it["w"] * PX)))
        th = max(8, int(round(tw * im.size[1] / im.size[0])))
        im = im.resize((tw, th), Image.LANCZOS)
        # 완전 투명에 가까운 픽셀 정리(잔여 마젠타 방지)
        p = im.load()
        for y in range(th):
            for x in range(tw):
                r, g, b, a = p[x, y]
                if a < 24:
                    p[x, y] = (0, 0, 0, 0)
                elif min(r, b) - g > 40:
                    p[x, y] = (g, g, g, a)
        dst = os.path.join(OUT, it["name"] + ".webp")
        im.save(dst, "WEBP", lossless=True, quality=100, method=4)
        made.append((it["name"], tw, th, round(os.path.getsize(dst) / 1024, 1)))
    for m in made:
        print("%-12s %4dx%-4d %6.1fKB" % m)
    print("total KB", round(sum(x[3] for x in made), 1))


main()
