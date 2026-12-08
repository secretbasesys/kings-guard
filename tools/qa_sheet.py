import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files","--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(800)
    out={}
    for kind,typ in [("choke","wall"),("fertile","mill")]:
        pg.evaluate("KG.debug.newRun('plains','sword'); KG.debug.gold(4000)"); pg.wait_for_timeout(200)
        pg.evaluate("""(a)=>{const s=G.S.slots.find(s=>s.kind===a[0]); G.build(s.id,a[1]); G.upgrade(s.id); G.upgrade(s.id); return s.b.tier;}""",[kind,typ])
        pos=pg.evaluate("""(k)=>{const s=G.S.slots.find(s=>s.kind===k); const v=R.view(); const r=document.getElementById('game').getBoundingClientRect(); return {x:r.x+v.ox+s.x*v.S, y:r.y+v.oy+s.y*v.S};}""",kind)
        pg.touchscreen.tap(pos["x"], pos["y"]-14); pg.wait_for_timeout(350)
        out[kind+"_sheet"]=pg.evaluate("!document.getElementById('sheetBuilding').classList.contains('hidden')")
        out[kind+"_branchCards"]=pg.evaluate("[...document.querySelectorAll('#bBranch .branch-card b')].map(e=>e.textContent)")
        out[kind+"_slotLine"]=pg.evaluate("document.getElementById('bSlotKind').textContent")
        pg.screenshot(path=S+"v14_sheet_%s.png"%kind)
        pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    print(json.dumps(out,ensure_ascii=False))
    print("errs",errs[:3])
    b.close()
