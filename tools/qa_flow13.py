import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(500)
    # 저장/이어서: 레벨·강화·유산이 복원되는가
    pg.evaluate("G.meta.legacy={b_gold:1,h_hp:1}; G.saveMeta(); KG.debug.newRun('plains','sword')")
    pg.evaluate("G.S.hero.lv=4; G.S.hero.xp=77; G.S.hero.up={dmg:2,crit:1}; G.S.pending=2; G.S.gold=321; G.saveRun()")
    pg.reload(); pg.wait_for_timeout(600)
    print("hasRun", pg.evaluate("G.hasRun()"))
    print("loadRun", pg.evaluate("G.loadRun()"), pg.evaluate("({lv:G.S.hero.lv,xp:Math.round(G.S.hero.xp),up:G.S.hero.up,pending:G.S.pending,gold:G.S.gold,max:G.S.hero.maxhp,leg:Object.keys(G.S.leg)})"))
    pg.evaluate("G.S.screen='title'; UI.onState()"); pg.wait_for_timeout(200)
    print("continue visible", pg.evaluate("!document.getElementById('btnContinue').classList.contains('hidden')"))
    # 4택 특전 화면
    pg.evaluate("G.meta.legacy={e_perk:1}; G.meta.fame=999; G.saveMeta(); KG.debug.newRun('plains','sword'); G.S.pending=0; G.S.screen='perk'")
    pg.evaluate("(()=>{const ch=G.perkChoices(); window.__ch=ch; G.S.screen='perk'; const l=document.getElementById('perkList'); l.innerHTML=''; ch.forEach(p=>{const c=document.createElement('button');c.className='perk-card';c.innerHTML='<div class=\"pc-ic\">✦</div><div><b>'+p.name+'</b><span>'+p.desc+'</span></div>';l.appendChild(c)}); UI.onState(); return ch.length})()")
    pg.wait_for_timeout(250)
    print("perk count", pg.evaluate("document.querySelectorAll('#sc-perk .perk-card').length"))
    pg.screenshot(path=S+"r_perk4.png")
    # 클리어 화면
    pg.evaluate("KG.debug.jump('plains',5); G.S.gold=3000; G.S.screen='day'")
    pg.evaluate("(()=>{const t=['tower','mill','wall','barracks','tower','mill','barracks','tower']; G.S.slots.forEach((s,i)=>G.build(s.id,t[i%8])); G.S.hero.lv=6; return 1})()")
    pg.evaluate("G.S.waves=[[{t:'goblin',n:1}]]; G.startNight(); G.S.waveState='fight'; G.S.enemies=[];")
    pg.evaluate("G.update(0.016); G.update(0.016)")
    pg.wait_for_timeout(400)
    print("clear screen", pg.evaluate("G.S.screen"), "clearFame", pg.evaluate("G.S.clearFame"), "fame", pg.evaluate("G.meta.fame"), "bestRec", pg.evaluate("G.meta.bestRec"))
    pg.screenshot(path=S+"r_clear.png")
    print("errors", errs[:5])
    b.close()
