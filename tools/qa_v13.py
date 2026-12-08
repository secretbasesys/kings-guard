#!/usr/bin/env python3
"""v1.3 QA: 유산 화면 · 레벨업 3택 · 서리 협곡 · 무한 변형 · 오버플로/성능"""
import os, sys, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"
SHOTS="/workspace/work/kings-guard/shots"

def main():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",
                            args=["--no-sandbox","--allow-file-access-from-files","--autoplay-policy=no-user-gesture-required"])
        out={}
        for w,h,tag,touch in [(390,844,"390",True),(360,640,"360",True),(320,568,"320",True),(844,390,"land",True)]:
            ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=2,has_touch=touch,is_mobile=touch)
            pg=ctx.new_page()
            errs=[]
            pg.on("pageerror",lambda e:errs.append("PE:"+str(e)))
            pg.on("console",lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
            pg.goto(URL); pg.wait_for_timeout(700)
            r={"tag":tag,"errors":errs}
            # 유산 화면
            pg.evaluate("G.loadMeta(); G.meta.fame=520; G.meta.legacy={}; G.saveMeta(); G.S.screen='legacy'; UI.onState()")
            pg.wait_for_timeout(300)
            r["legacy_nodes"]=pg.evaluate("document.querySelectorAll('.lg-node').length")
            r["legacy_can"]=pg.evaluate("document.querySelectorAll('.lg-node.can').length")
            r["legacy_overflow"]=pg.evaluate("(()=>{const e=document.querySelector('.legacy-body');return [e.scrollWidth,e.clientWidth,document.documentElement.scrollWidth,innerWidth]})()")
            if tag in ("390","320"): pg.screenshot(path=f"{SHOTS}/v13_legacy_{tag}.png")
            # 유산 해금 → 효과
            pg.evaluate("G.legacyUnlock('b_gold'); G.legacyUnlock('h_hp'); UIView=1")
            r["fame_left"]=pg.evaluate("G.meta.fame")
            # 전장 화면 (서리 협곡)
            pg.evaluate("KG.debug.jump('frost',3); KG.debug.gold(900); UI.onState()")
            pg.wait_for_timeout(500)
            r["frost_slots"]=pg.evaluate("G.S.slots.length")
            r["leg_effects"]={"gold":pg.evaluate("G.S.gold"),"hpmax":pg.evaluate("G.S.hero.maxhp")}
            if tag=="390": pg.screenshot(path=f"{SHOTS}/v13_frost_day.png")
            # 레벨업 → 3택
            pg.evaluate("""(()=>{const t=['tower','mill','barracks','wall','tower','wall','tower','barracks'];
              G.S.slots.forEach((s,i)=>G.build(s.id,t[i%8]));return 1})()""")
            pg.click("#btnNight"); pg.wait_for_timeout(1500)
            pg.evaluate("G.S.hero.xp=999")  # 다음 처치에서 레벨업
            pg.evaluate("G.S.enemies.forEach(e=>e.hp=e.hp)") 
            st=pg.evaluate("KG.debug.autoplay(300)")
            r["night_screen"]=st["screen"]; r["lv"]=st["hero"]["lv"]; r["pending"]=st["pending"]
            if st["screen"]=="dawn":
                pg.click("#btnDawnNext"); pg.wait_for_timeout(300)
                r["after_dawn"]=pg.evaluate("G.S.screen")
                if pg.evaluate("G.S.screen")=="lvlup":
                    r["cards"]=pg.evaluate("document.querySelectorAll('#lvlList .perk-card').length")
                    if tag=="390": pg.screenshot(path=f"{SHOTS}/v13_lvlup_390.png")
                    pg.click("#lvlList .perk-card"); pg.wait_for_timeout(250)
                    r["up"]=pg.evaluate("G.S.hero.up")
                    if pg.evaluate("G.S.screen")=="perk":
                        pg.click(".perk-card"); pg.wait_for_timeout(250)
                r["day2"]=pg.evaluate("G.S.screen")
            # 무한 변형
            pg.evaluate("KG.debug.jump('endless',10); KG.debug.gold(2000); UI.onState()")
            pg.evaluate("""(()=>{const t=['tower','tower','barracks','mill','tower','mill','tower','barracks'];
              G.S.slots.forEach((s,i)=>G.build(s.id,t[i%8]));return 1})()""")
            pg.click("#btnNight"); pg.wait_for_timeout(2200)
            r["mut"]=pg.evaluate("G.S.mut && G.S.mut.id")
            r["mut_chip"]=pg.evaluate("document.getElementById('mutchip').textContent")
            if tag=="390": pg.screenshot(path=f"{SHOTS}/v13_mut_fog.png")
            # 오버플로 · fps
            pg.wait_for_timeout(4000)
            r["fps"]=round(pg.evaluate("KG.debug.fps()"),1)
            r["overflow"]=pg.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,ih:innerHeight})")
            r["errors"]=errs[:8]
            out[tag]=r
            print(json.dumps(r,ensure_ascii=False),flush=True)
            ctx.close()
        b.close()
    open("/workspace/work/kings-guard/v13_report.json","w").write(json.dumps(out,ensure_ascii=False,indent=1))

main()
