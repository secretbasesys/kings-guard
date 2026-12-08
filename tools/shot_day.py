import os, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files","--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs=[]
    pg.on("pageerror",lambda e:errs.append("PE:"+str(e)))
    pg.on("console",lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
    pg.goto(URL); pg.wait_for_timeout(900)
    for bf in ["plains","bridges","fortress","frost"]:
        pg.evaluate("KG.debug.newRun('%s','sword')"%bf); pg.wait_for_timeout(400)
        pg.screenshot(path=S+"v14a_day_%s.png"%bf)
    # 건설 시트(추천 배지) — 고지대 터
    pg.evaluate("KG.debug.newRun('plains','sword'); KG.debug.gold(2000)"); pg.wait_for_timeout(300)
    pos = pg.evaluate("(()=>{const s=G.S.slots.find(s=>s.kind==='high'); const v=R.view(); const r=document.getElementById('game').getBoundingClientRect(); return {x:r.x+v.ox+s.x*v.S, y:r.y+v.oy+s.y*v.S};})()")
    pg.touchscreen.tap(pos["x"], pos["y"])
    pg.wait_for_timeout(350)
    print("sheet", pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')"))
    print("kind line", pg.evaluate("document.getElementById('buildSlotKind').textContent"))
    print("badges", pg.evaluate("[...document.querySelectorAll('.bc-badge')].map(e=>e.textContent)"))
    pg.screenshot(path=S+"v14a_sheet_high.png")
    print("errors", errs[:5])
    b.close()
