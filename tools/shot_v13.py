import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate("G.meta.fame=600;G.meta.legacy={b_gold:1,h_hp:1};G.saveMeta();KG.debug.jump('frost',3);UI.onState()")
    pg.wait_for_timeout(500)
    pg.screenshot(path="shots/v13_frost_day.png")
    pg.evaluate("G.S.hero.xp=44; G.startNight()"); pg.wait_for_timeout(2600)
    pg.evaluate("KG.debug.autoplay(5)"); pg.wait_for_timeout(150)
    pg.screenshot(path="shots/v13_levelfx.png")
    print("lv",pg.evaluate("G.S.hero.lv"),"errors",errs[:3])
    b.close()
