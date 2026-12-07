#!/usr/bin/env python3
"""킹스 가드 스모크 테스트: 콘솔 에러 · 화면 캡처"""
import sys, os, json, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file://" + (sys.argv[1] if len(sys.argv) > 1 else "/workspace/downloads/kings-guard.html") + "#qa"
SHOTS = os.path.join(ROOT, "shots")
os.makedirs(SHOTS, exist_ok=True)


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome", args=["--no-sandbox","--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required"])
        pg = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.goto(URL)
        pg.wait_for_timeout(1200)
        pg.screenshot(path=os.path.join(SHOTS, "smoke_title.png"))
        st = pg.evaluate("window.KG ? window.KG.state() : null")
        print("state:", json.dumps(st, ensure_ascii=False)[:300])
        # 새 여정
        pg.click("#btnNew")
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(SHOTS, "smoke_map.png"))
        pg.click(".map-card")
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(SHOTS, "smoke_intro.png"))
        pg.click("#btnIntroStart")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(SHOTS, "smoke_day.png"))
        print("day state:", json.dumps(pg.evaluate("KG.state()"), ensure_ascii=False)[:400])
        # 슬롯 탭 (첫 슬롯 위치 계산)
        box = pg.eval_on_selector("#game", "el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}")
        s = pg.evaluate("KG.state().slots[0]")
        print("slot0", s)
        # world -> screen
        cx = box["x"] + box["w"] * (s["id"] and 0 or 0)
        # use direct debug API for build, then screenshot
        print(pg.evaluate("KG.debug.build(KG.state().slots[0].id,'tower')"))
        print(pg.evaluate("KG.debug.build(KG.state().slots[4].id,'mill')"))
        pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(SHOTS, "smoke_day_built.png"))
        print("errors:", errs)
        b.close()


run()
