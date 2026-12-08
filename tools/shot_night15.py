import os, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,844)
tag=sys.argv[3] if len(sys.argv)>3 else "n"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    ctx=b.new_context(viewport={"width":W,"height":H}, has_touch=True, device_scale_factor=2)
    pg=ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(800)
    for bf in ["plains","bridges","fortress","frost"]:
        pg.evaluate("""(bf)=>{
          localStorage.clear();
          KG.debug.newRun(bf,'sword'); G.S.gold=99999;
          const kinds=['tower','arcane','mortar','wall','barracks','mill','forge'];
          const brs=['flame','ice','quake','thorn','heavy','royal','warforge'];
          G.S.slots.forEach((s,i)=>{ const t=kinds[i%kinds.length]; G.build(s.id,t); while(G.upgrade(s.id)){} G.branch(s.id,brs[i%brs.length]); });
          G.upgradeCastle(); G.upgradeCastle();
          G.S.hero.lv=8; G.S.hero.awaken=true;
          G.startNight();
          KG.debug.spawn('orc','',5); KG.debug.spawn('garcher','',3); KG.debug.spawn('dknight','',2);
        }""", bf)
        pg.wait_for_timeout(2600)
        pg.screenshot(path=f"shots/v15_{tag}_{bf}_night.png")
    ctx.close(); b.close()
print("night shots")
