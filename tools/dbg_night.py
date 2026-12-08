import os, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
bf=sys.argv[1] if len(sys.argv)>1 else 'frost'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(600)
    pg.evaluate("""(bf)=>{ KG.debug.newRun(bf,'sword'); G.S.gold=300;
      G.S.slots.filter(s=>s.kind==='high').slice(0,2).forEach(s=>G.build(s.id,'tower'));
      G.startNight(); return 1; }""", bf)
    for i in range(10):
        pg.wait_for_timeout(1500)
        print(pg.evaluate("""()=>{const S=G.S; return {hp:Math.round(S.castle.hp),en:S.enemies.length,
          near: S.enemies.filter(e=>Math.hypot(e.x-D.CASTLE.x,e.y-D.CASTLE.y)<300).length,
          hero: S.hero?[Math.round(S.hero.x),Math.round(S.hero.y),Math.round(S.hero.hp),S.hero.dead]:null,
          wave:S.waveIdx+'/'+S.waveCount, st:S.waveState, kinds:S.enemies.slice(0,3).map(e=>e.type+'@'+Math.round(Math.hypot(e.x-D.CASTLE.x,e.y-D.CASTLE.y)))}}"""))
    b.close()
