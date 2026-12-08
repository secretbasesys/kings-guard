import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    ctx=b.new_context(viewport={"width":844,"height":390},has_touch=True,is_mobile=True)
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(500)
    pg.evaluate("G.meta.fame=800; G.meta.legacy={b_gold:1}; G.saveMeta(); G.S.screen='legacy'; UI.onState()")
    pg.wait_for_timeout(300)
    pg.screenshot(path="/workspace/work/kings-guard/shots/r_legacy_land.png")
    print("land overflow", pg.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,ih:innerHeight})"))
    # 설정 초기화가 유산·명성을 지우는가
    pg.evaluate("G.S.screen='settings'; UI.onState()"); pg.wait_for_timeout(150)
    pg.evaluate("document.getElementById('btnWipe').click()"); pg.wait_for_timeout(200)
    print("after wipe", pg.evaluate("({fame:G.meta.fame,legacy:Object.keys(G.meta.legacy),migrated:G.meta.migrated})"))
    print("errors", errs[:4])
    b.close()
