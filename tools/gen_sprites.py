#!/usr/bin/env python3
"""매니페스트에서 아직 없는 스프라이트를 images CLI로 생성한다.
usage: gen_sprites.py <start> <count>
"""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "assets_raw")
M = json.load(open(os.path.join(ROOT, "tools/sprites_manifest.json"), encoding="utf-8"))
start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
count = int(sys.argv[2]) if len(sys.argv) > 2 else 5

items = M["items"]
n = 0
for i, it in enumerate(items):
    if i < start:
        continue
    if n >= count:
        break
    out = os.path.join(RAW, it["name"] + ".png")
    if os.path.exists(out) and it.get("done"):
        continue
    n += 1
    prompt = M["style"] + it["prompt"]
    print(f"[{i}] {it['name']} ...", flush=True)
    r = subprocess.run(["images", prompt, "--out", out], capture_output=True, text=True)
    ok = r.returncode == 0 and os.path.exists(out)
    print(("  ok " if ok else "  FAIL ") + (r.stdout or r.stderr)[:300].replace("\n", " "), flush=True)
    if not ok and "quota" in (r.stdout + r.stderr).lower():
        print("QUOTA STOP", flush=True)
        break
print("done", n)
