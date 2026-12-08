#!/usr/bin/env python3
"""진단: 실터치 탭 뒤에 오는 click 이 어느 요소로 가는지."""
import os
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",
                          args=["--no-sandbox", "--disable-dev-shm-usage",
                                "--allow-file-access-from-files",
                                "--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(800)
    pg.evaluate("KG.debug.newRun('plains','sword')")
    pg.evaluate("KG.debug.gold(3000)"); pg.wait_for_timeout(200)
    pg.evaluate("""()=>{window.__log=[];
      ['pointerdown','pointerup','click','touchend'].forEach(t=>
        document.addEventListener(t,e=>window.__log.push(t+' -> '+e.target.tagName+'#'+(e.target.id||'')+'.'+(e.target.className||'')),
          true));}""")
    bx = pg.eval_on_selector("#game", "e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y}}")
    v = pg.evaluate("R.view()")
    x = bx["x"] + v["ox"] + 500 * v["S"]
    y = bx["y"] + v["oy"] + 200 * v["S"]
    pg.touchscreen.tap(x, y)
    pg.wait_for_timeout(60)
    print("open@60ms", pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')"))
    pg.wait_for_timeout(400)
    print("open@460ms", pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')"))
    for l in pg.evaluate("window.__log"):
        print("  ", l)
    b.close()
