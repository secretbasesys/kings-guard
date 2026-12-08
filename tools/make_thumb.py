#!/usr/bin/env python3
"""아케이드 허브 카드 썸네일(960x540 webp)을 현재 빌드의 낮 화면에서 다시 뽑는다."""
import os, glob
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
from PIL import Image

RAW = "/workspace/work/arcade-hub/raw_thumbs/kings-guard_v14.png"
OUT = "/workspace/work/arcade-hub/thumbs/kings-guard.webp"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",
                          args=["--no-sandbox", "--disable-dev-shm-usage",
                                "--allow-file-access-from-files",
                                "--autoplay-policy=no-user-gesture-required"])
    pg = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
    pg.goto("file:///workspace/downloads/kings-guard.html#qa")
    pg.wait_for_timeout(900)
    pg.evaluate("KG.debug.newRun('plains','sword')")
    pg.evaluate("KG.debug.gold(3000)")
    pg.evaluate("""()=>{const t=['wall','tower','mill','barracks'];
      G.S.slots.forEach((s,i)=>{ if(i%2===0) KG.debug.build(s.id,t[(i/2)%4]); });
      G.S.slots.forEach(s=>{if(s.b){G.upgrade(s.id);G.upgrade(s.id);}});
      G.S.slots.forEach(s=>{if(s.b&&s.b.tier>=3){G.branch(s.id, s.b.type==='wall'?'thorn':(s.b.type==='tower'?'flame':(s.b.type==='mill'?'royal':'heavy')));}});
      G.S.hero.lv=5; G.S.hero.xp=40; return 1}""")
    pg.wait_for_timeout(1200)
    box = pg.eval_on_selector("#game", "e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}")
    pg.screenshot(path=RAW, clip={"x": box["x"], "y": box["y"], "width": box["w"], "height": box["h"]})
    b.close()

im = Image.open(RAW).convert("RGB")
w, h = im.size
target = w * 9 / 16
if h > target:
    nh = int(round(target)); top = int(round((h - nh) * 0.5))
    im = im.crop((0, top, w, top + nh))
else:
    nw = int(round(h * 16 / 9)); left = (w - nw) // 2
    im = im.crop((left, 0, left + nw, h))
im = im.resize((960, 540), Image.LANCZOS)
im.save(OUT, "WEBP", quality=84, method=6)
print("thumb", OUT, os.path.getsize(OUT) // 1024, "KB")
