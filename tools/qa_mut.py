import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(400)
    print(pg.evaluate("[9,10,15,19,20,25,30,35].map(n=>[n,(D.mutFor(n)||{}).id||null])"))
    # golden: gold per kill x2, hp +15%
    pg.evaluate("KG.debug.jump('endless',20); G.S.gold=0; G.S.mut=D.mutFor(20); G.S.enemies=[]; G.S.waves=[[{t:'goblin',n:1}]]; G.S.waveIdx=0; G.S.isNight=true; G.S.waveState='spawning'; G.S.spawnQ=[];")
    pg.evaluate("G.startNight=G.startNight")
    print("mut",pg.evaluate("G.S.mut.id"))
    pg.evaluate("G.S.isNight=true; G.S.enemies=[]; G.S.waves=[[{t:'goblin',n:1}]]; G.S.waveState='spawning'; G.S.waveIdx=0; G.S.waveState='fight'; G.S.spawnQ=[];")
    pg.evaluate("(()=>{const e=Object.assign({}, {type:'goblin',def:D.ENEMY.goblin,x:500,y:600,hp:1,maxhp:1,gold:0}); G.S.enemies.push(e); })()")
    # trigger kill via update? simpler: call kill through damage
    gold0=pg.evaluate("G.S.gold")
    pg.evaluate("G.S.enemies.forEach(e=>{e.hp=0;}); G.update(0.016)")
    print("gold gain", pg.evaluate("G.S.gold")-gold0, "xp", pg.evaluate("Math.round(G.S.hero.xp)"))
    b.close()
