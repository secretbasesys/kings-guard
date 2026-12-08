#!/usr/bin/env python3
"""아케이드 허브 카드 썸네일(960x540 webp)을 현재 빌드의 낮 화면에서 다시 뽑는다."""
import os, glob
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
from PIL import Image

RAW = "/workspace/work/arcade-hub/raw_thumbs/kings-guard_v15.png"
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
    pg.evaluate("""()=>{const t=['tower','arcane','mortar','wall','barracks','mill','forge'];
      const br=['flame','ice','quake','thorn','heavy','royal','warforge'];
      G.S.slots.forEach((s,i)=>{ if (s.y >= 260) KG.debug.build(s.id,t[i%t.length]); });
      G.S.slots.forEach(s=>{if(s.b){G.upgrade(s.id);G.upgrade(s.id);G.branch(s.id, br[G.S.slots.indexOf(s)%br.length]);}});
      G.upgradeCastle(); G.upgradeCastle();
      G.S.hero.lv=5; G.S.hero.xp=40; return 1}""")
    pg.evaluate("()=>{const t=document.getElementById('toast'); if(t) t.classList.add('hidden'); const c=document.getElementById('coach'); if(c) c.classList.add('hidden'); return 1}")
    pg.wait_for_timeout(900)
    box = pg.eval_on_selector("#game", "e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}")
    pg.screenshot(path=RAW, clip={"x": box["x"], "y": box["y"], "width": box["w"], "height": box["h"]})
    b.close()

im = Image.open(RAW).convert("RGB")
w, h = im.size
# 정사각 아레나를 잘라내지 않고 16:9 카드에 가운데로 앉힌다 (양옆은 같은 초록 계열)
side = 540
sq = im.resize((side, side), Image.LANCZOS)
canvas = Image.new("RGB", (960, 540), (26, 52, 36))
# 좌우로 이어지는 배경: 아레나 가장자리 색을 늘려 붙인다
left_col = sq.crop((0, 0, 2, side)).resize((210, side), Image.LANCZOS)
right_col = sq.crop((side - 2, 0, side, side)).resize((210, side), Image.LANCZOS)
canvas.paste(left_col, (0, 0)); canvas.paste(right_col, (750, 0))
canvas.paste(sq, (210, 0))
im = canvas
im.save(OUT, "WEBP", quality=86, method=6)
print("thumb", OUT, os.path.getsize(OUT) // 1024, "KB")
