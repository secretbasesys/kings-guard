#!/usr/bin/env python3
import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files","--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":390,"height":844})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(600)
    pg.evaluate("G.meta.fame=640; G.meta.legacy={b_gold:1,h_hp:1}; G.meta.cleared={plains:5,bridges:6,fortress:7}; G.meta.ach={legacy1:1,clear_plains:1}; G.saveMeta(); UI.onState()")
    pg.wait_for_timeout(200)
    pg.click("#btnLegacy"); pg.wait_for_timeout(350)
    pg.screenshot(path=S+"r_legacy.png")
    pg.evaluate("G.S.screen='title'; UI.onState()"); pg.wait_for_timeout(200)
    pg.screenshot(path=S+"r_title.png")
    pg.click("#btnNew"); pg.wait_for_timeout(350)
    pg.screenshot(path=S+"r_map.png")
    # 4번째 전장 카드 확인
    print("cards", pg.evaluate("document.querySelectorAll('.map-card').length"),
          "locked", pg.evaluate("document.querySelectorAll('.map-card.locked').length"))
    # 서리 협곡: 밤 + 보스
    pg.evaluate("KG.debug.jump('frost',6); G.S.gold=2000")
    pg.evaluate("""(()=>{const t=['tower','mill','barracks','wall','tower','wall','tower','barracks'];
      G.S.slots.forEach((s,i)=>G.build(s.id,t[i%8]));
      G.S.slots.forEach(s=>{if(s.b){while(G.upgrade(s.id)){}}});return 1})()""")
    pg.wait_for_timeout(400)
    pg.screenshot(path=S+"r_frost_built.png")
    pg.click("#btnNight"); pg.wait_for_timeout(2500)
    pg.evaluate("G.S.waves=[[{t:'boss_frost',n:1,boss:true}]]; G.S.waveIdx=0; G.S.waveState='pre'; G.S.waveTimer=0.1")
    pg.wait_for_timeout(2600)
    pg.evaluate("KG.debug.autoplay(6)")
    pg.wait_for_timeout(300)
    print("boss", pg.evaluate("G.S.boss && G.S.boss.type"))
    pg.screenshot(path=S+"r_frost_boss.png")
    # 무한 변형
    pg.evaluate("KG.debug.jump('endless',10); G.S.gold=2500")
    pg.evaluate("""(()=>{const t=['tower','tower','barracks','mill','tower','mill','tower','barracks'];
      G.S.slots.forEach((s,i)=>G.build(s.id,t[i%8]));return 1})()""")
    pg.evaluate("document.getElementById('btnNight').click()")
    pg.wait_for_timeout(2600)
    pg.screenshot(path=S+"r_mut_fog.png")
    # 레벨업 3택
    pg.evaluate("KG.debug.jump('plains',2); G.S.pending=1; G.S.hero.lv=4; G.startNight(); G.S.enemies=[];")
    pg.evaluate("G.S.waves=[[{t:'goblin',n:1}]]; G.S.waveState='fight'; G.S.enemies=[];")
    pg.evaluate("G.update(0.05)")
    pg.wait_for_timeout(600)
    pg.evaluate("document.getElementById('btnDawnNext') && G.S.screen==='dawn' && document.getElementById('btnDawnNext').click()")
    pg.wait_for_timeout(300)
    pg.evaluate("G.S.screen='lvlup'; G.S.pending=1; UI.onState()")
    pg.wait_for_timeout(250)
    pg.screenshot(path=S+"r_lvlup.png")
    print("errors", errs[:5])
    b.close()
