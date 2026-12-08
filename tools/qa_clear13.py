import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(500)
    pg.evaluate("G.meta.fame=0; G.meta.legacy={}; G.meta.cleared={}; G.meta.bestRec={}; G.saveMeta(); KG.debug.jump('plains',5)")
    pg.evaluate("(()=>{const t=['tower','mill','wall','barracks','tower','mill','barracks','tower']; G.S.slots.forEach((s,i)=>G.build(s.id,t[i%8])); G.S.hero.lv=6; G.S.kills=123; G.S.goldEarned=765; return 1})()")
    pg.evaluate("G.startNight(); G.S.waves=[[]]; G.S.waveIdx=0; G.S.waveState='fight'; G.S.enemies=[]; G.S.spawnQ=[];")
    pg.evaluate("G.update(0.016); G.update(0.016)")
    pg.wait_for_timeout(400)
    print("screen",pg.evaluate("G.S.screen"),"clearFame",pg.evaluate("G.S.clearFame"),"fame",pg.evaluate("G.meta.fame"),
          "cleared",pg.evaluate("G.meta.cleared"),"bestRec",pg.evaluate("G.meta.bestRec"),"ach",pg.evaluate("Object.keys(G.meta.ach)"))
    pg.screenshot(path="/workspace/work/kings-guard/shots/r_clear.png")
    print("errors",errs[:4])
    b.close()
