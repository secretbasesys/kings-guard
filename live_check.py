#!/usr/bin/env python3
"""라이브 URL 실터치 점검: 390x844 터치스크린으로 8자리 + 탭 → 시트 열림 비율."""
import os, sys, json
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://secretbasesys.github.io/kings-guard/?qa"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",
                          args=["--no-sandbox", "--disable-dev-shm-usage",
                                "--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="load", timeout=45000)
    pg.wait_for_timeout(1500)
    ver = pg.evaluate("window.D ? D.VERSION : (document.getElementById('verTag')||{}).textContent")
    # 실제 UI로 시작: 새 여정 → 지도 → 첫 전장 → 시작
    pg.tap("#btnNew"); pg.wait_for_timeout(400)
    pg.tap(".map-card"); pg.wait_for_timeout(400)
    pg.tap("#btnIntroStart"); pg.wait_for_timeout(600)
    screen = pg.evaluate("G.S.screen")
    gold = pg.evaluate("G.S.gold")
    bx = pg.eval_on_selector("#game", "e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y}}")
    v = pg.evaluate("R.view()")
    slots = pg.evaluate("G.S.slots.map(s=>({id:s.id,x:s.x,y:s.y}))")
    ok = 0
    for s in slots:
        x = bx["x"] + v["ox"] + s["x"] * v["S"]
        y = bx["y"] + v["oy"] + s["y"] * v["S"]
        pg.touchscreen.tap(x, y)
        pg.wait_for_timeout(140)
        if pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')"):
            ok += 1
            pg.tap("#sheetBuild .close-sheet")
            pg.wait_for_timeout(120)
    print(json.dumps({"version": ver, "screen": screen, "gold": gold,
                      "taps": f"{ok}/{len(slots)}", "errors": errs[:3]}, ensure_ascii=False))
    b.close()
