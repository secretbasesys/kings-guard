#!/usr/bin/env python3
"""v1.5.0 신규 스프라이트 생성: tools/sprites_v15.json 의 항목 중 원본이 없는 것만."""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "assets_raw")
M = json.load(open(os.path.join(ROOT, "tools/sprites_v15.json"), encoding="utf-8"))
start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
count = int(sys.argv[2]) if len(sys.argv) > 2 else 4
n = 0
for i, it in enumerate(M["items"]):
    if i < start: continue
    if n >= count: break
    out = os.path.join(RAW, it["name"] + ".png")
    if os.path.exists(out):
        print("skip", it["name"], flush=True); continue
    n += 1
    print(f"[{i}] {it['name']} ...", flush=True)
    r = subprocess.run(["images", M["style"] + it["prompt"], "--out", out], capture_output=True, text=True)
    ok = r.returncode == 0 and os.path.exists(out)
    print(("  ok " if ok else "  FAIL ") + (r.stdout or r.stderr)[:200].replace("\n", " "), flush=True)
    if not ok and "quota" in (r.stdout + r.stderr).lower():
        print("QUOTA STOP"); break
print("done", n)
