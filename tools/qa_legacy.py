#!/usr/bin/env python3
"""v1.3 유산·이관 검사: kg_meta_v1 소급 명성, 유산 효과가 실제 수치에 반영되는지."""
import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"

def main():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
        ctx=b.new_context(viewport={"width":390,"height":844})
        pg=ctx.new_page()
        errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        # 1) 구 저장(v1.2.0) 이관
        pg.goto(URL); pg.wait_for_timeout(400)
        old={"cleared":{"plains":5,"bridges":6,"fortress":7},"best":{"endless":12},
             "ach":{("a%d"%i):1 for i in range(18)},"seen":{"goblin":1},"totalKills":800,"totalGold":2600,
             "settings":{"music":True,"sfx":True},"lastBf":"fortress"}
        pg.evaluate("localStorage.setItem('kg_meta_v1', %s)" % json.dumps(json.dumps(old)))
        pg.reload(); pg.wait_for_timeout(600)
        r={}
        r["migrated"]=pg.evaluate("G.meta.migrated")
        r["fame"]=pg.evaluate("G.meta.fame")
        r["migrationFame"]=pg.evaluate("G.meta.migrationFame")
        r["clearedKept"]=pg.evaluate("Object.keys(G.meta.cleared).length")
        r["achKept"]=pg.evaluate("Object.keys(G.meta.ach).length")
        r["expect"]=3*120+18*30+12*20
        # 2) 유산 해금 → 수치
        pg.evaluate("G.meta.fame=3000; G.meta.legacy={}; G.saveMeta()")
        for nid in ["b_gold","b_wall","b_castle","b_t4","h_hp","h_spin","h_boot","h_xp","e_tax","e_kill","e_dawn","e_perk"]:
            ok=pg.evaluate("G.legacyUnlock('%s')"%nid)
            if not ok: r.setdefault("failUnlock",[]).append(nid)
        r["legacyCount"]=pg.evaluate("Object.keys(G.meta.legacy).length")
        r["fameLeft"]=pg.evaluate("G.meta.fame")
        pg.evaluate("KG.debug.newRun('plains','sword')")
        r["startGold"]=pg.evaluate("G.S.gold")
        r["castleMax"]=pg.evaluate("G.S.castle.max")
        r["heroMax"]=pg.evaluate("G.S.hero.maxhp")
        r["wallCost"]=pg.evaluate("D.buildCost('wall', G.S.leg)")
        r["towerCost"]=pg.evaluate("D.buildCost('tower', G.S.leg)")
        r["perkChoices"]=pg.evaluate("G.perkChoices().length")
        r["build"]=pg.evaluate("(()=>{G.S.gold=9999; const id=G.S.slots[0].id; G.build(id,'tower'); const a=G.upgrade(id),b=G.upgrade(id),c=G.upgrade(id),d=G.upgrade(id); return {a,b,c,d,tier:G.S.slots[0].b.tier, dmg:D.bstat(G.S.slots[0].b,G.S.perks).dmg, hp:D.bstat(G.S.slots[0].b,G.S.perks).maxhp}})()")
        r["branchThenT4"]=pg.evaluate("(()=>{G.S.gold=9999; const s=G.S.slots[1]; G.build(s.id,'tower'); G.upgrade(s.id);G.upgrade(s.id);G.branch(s.id,'flame'); const up=G.upgrade(s.id); return {up, tier:s.b.tier, dmg:D.bstat(s.b,{}).dmg, splash:D.bstat(s.b,{}).splash}})()")
        r["heroMods"]=pg.evaluate("(()=>{const h=G.S.hero; h.lv=8; h.up={dmg:2,crit:1}; h.awaken=true; const m=G.heroMods(); return {dmg:Math.round(m.dmg*10)/10, crit:Math.round(m.crit*100)/100, cd:Math.round(m.cd*100)/100, pierce:m.pierce}})()")
        r["errors"]=errs[:6]
        print(json.dumps(r,ensure_ascii=False,indent=1))
        b.close()
main()
