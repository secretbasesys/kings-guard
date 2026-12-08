import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
JS = """
(mut) => {
  KG.debug.jump('endless', 5);
  G.S.mut = mut ? D.MUTATIONS.find(m=>m.id===mut) : null;
  G.S.isNight = true; G.S.screen='day';
  G.S.waves=[[{t:'goblin',n:1}]]; G.S.waveIdx=0; G.S.waveIdx=0; G.S.waveState='spawning';
  G.S.spawnQ=[{t:'goblin',lane:'n',at:0}];
  G.update(1/60);
  const e=G.S.enemies[0]; if(!e) return {err:'no spawn'};
  const hpRatio = e.maxhp / D.ENEMY.goblin.hp;
  e.hp = 0.0001; e.x=G.S.hero.x+40; e.y=G.S.hero.y;
  const gold0=G.S.gold, xp0=G.S.hero.xp, k0=G.S.kills;
  G.S.hero.atkCd=0; G.update(1/60);
  return {hpRatio: Math.round(hpRatio*100)/100, gold: G.S.gold-gold0, xp: Math.round((G.S.hero.xp-xp0)*10)/10, kills: G.S.kills-k0};
}
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(400)
    print("none  ", pg.evaluate(JS, None))
    print("golden", pg.evaluate(JS, "golden"))
    print("twin  ", pg.evaluate(JS, "twin"))
    b.close()
