#!/usr/bin/env python3
"""킹스 가드 화면 캡처: 낮 화면(빈 패드) · 누르는 순간 · 건설 시트."""
import os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"
S = "/workspace/work/kings-guard/shots"
tag = sys.argv[1] if len(sys.argv) > 1 else "v12"


def open_day(b, w, h, touch=True, gold=300):
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2,
                    has_touch=touch, is_mobile=touch)
    pg.goto(URL)
    pg.wait_for_timeout(900)
    pg.evaluate("KG.debug.newRun('plains','sword')")
    pg.evaluate("(g)=>KG.debug.gold(g)", gold)
    pg.wait_for_timeout(400)
    return pg


def slot_screen(pg, wx, wy):
    bx = pg.eval_on_selector("#game", "e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y}}")
    v = pg.evaluate("R.view()")
    return bx["x"] + v["ox"] + wx * v["S"], bx["y"] + v["oy"] + wy * v["S"]


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME,
                          args=["--no-sandbox", "--allow-file-access-from-files",
                                "--autoplay-policy=no-user-gesture-required"])
    pg = open_day(b, 390, 844)
    pg.screenshot(path=f"{S}/{tag}_390x844_day.png")
    x, y = slot_screen(pg, 500, 200)
    pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(140)
    pg.screenshot(path=f"{S}/{tag}_390x844_press.png")
    pg.mouse.up(); pg.wait_for_timeout(320)
    pg.screenshot(path=f"{S}/{tag}_390x844_buildsheet.png")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    pg.evaluate("""()=>{G.S.slots.forEach((s,i)=>{if(i%2===0)G.build(s.id,['wall','tower','barracks','mill'][Math.floor(i/2)%4])});return 1}""")
    pg.wait_for_timeout(350)
    pg.screenshot(path=f"{S}/{tag}_390x844_mixed.png")
    pg.close()

    pg = open_day(b, 320, 568)
    pg.screenshot(path=f"{S}/{tag}_320x568_day.png")
    pg.close()

    pg = open_day(b, 844, 390)
    pg.wait_for_timeout(250)
    pg.screenshot(path=f"{S}/{tag}_844x390_day.png")
    pg.close()
    b.close()
print("shots ok")
