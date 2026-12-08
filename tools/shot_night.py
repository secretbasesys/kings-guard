import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files","--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(800)
    pg.evaluate("KG.debug.newRun('fortress','hammer'); KG.debug.gold(9000)"); pg.wait_for_timeout(200)
    pg.evaluate("""(()=>{const S=G.S;
      const t={choke:'wall',high:'tower',fertile:'mill'};
      S.slots.forEach(s=>{ if(s.kind==='fertile') return; G.build(s.id,t[s.kind]); });
      S.slots.forEach(s=>{ if(!s.b) return; while(G.upgrade(s.id)){} });
      S.slots.forEach(s=>{ if(!s.b||s.b.tier<3) return;
        G.branch(s.id, s.b.type==='wall'?'thorn':(s.b.type==='tower'?'flame':'heavy')); });
      G.startNight();
      KG.debug.spawn('charger','n',2); KG.debug.spawn('icemage','e',2);
      return 1;})()""")
    pg.wait_for_timeout(1500)
    pg.evaluate("KG.debug.autoplay(3)")
    pg.wait_for_timeout(300)
    pg.screenshot(path=S+"v14_night_fortress.png")
    print("screen", pg.evaluate("G.S.isNight"), "err", errs[:2])
    b.close()
