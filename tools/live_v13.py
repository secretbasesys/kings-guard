#!/usr/bin/env python3
"""라이브 v1.3.0 확인: 타이틀·유산 화면·레벨 배지"""
import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="https://secretbasesys.github.io/kings-guard/?qa"
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--disable-dev-shm-usage"])
    ctx=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,has_touch=True,is_mobile=True)
    pg=ctx.new_page(); errs=[]; fails=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.on("requestfailed",lambda r:fails.append(r.url))
    pg.goto(URL,wait_until="load",timeout=45000); pg.wait_for_timeout(1500)
    print("version", pg.evaluate("D.VERSION"), "title", pg.evaluate("G.S.screen"))
    pg.screenshot(path=S+"live_v13_title.png")
    pg.evaluate("G.meta.fame=480; G.meta.legacy={}; G.saveMeta(); G.S.screen='legacy'; UI.onState()")
    pg.wait_for_timeout(400)
    print("legacy nodes", pg.evaluate("document.querySelectorAll('.lg-node').length"))
    pg.screenshot(path=S+"live_v13_legacy.png")
    pg.evaluate("G.legacyUnlock('b_gold'); G.S.screen='title'; UI.onState()")
    pg.tap("#btnNew"); pg.wait_for_timeout(400)
    print("map cards", pg.evaluate("document.querySelectorAll('.map-card').length"))
    pg.screenshot(path=S+"live_v13_map.png")
    pg.tap(".map-card"); pg.wait_for_timeout(400)
    pg.tap("#btnIntroStart"); pg.wait_for_timeout(600)
    print("screen", pg.evaluate("G.S.screen"), "gold", pg.evaluate("G.S.gold"), "hpmax", pg.evaluate("G.S.hero.maxhp"))
    pg.screenshot(path=S+"live_v13_day.png")
    print("errors", errs[:3], "fails", fails[:2])
    b.close()
