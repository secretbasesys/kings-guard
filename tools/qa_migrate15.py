import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
out={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    ctx=b.new_context(viewport={"width":390,"height":844}, has_touch=True)
    pg=ctx.new_page()
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(500)
    # v1.4 메타 + 런을 심는다 (kg_meta_v1 / kg_run_v2)
    old_meta={
      "cleared":{"plains":5,"bridges":6},"best":{"endless":11},"ach":{"first_wall":1,"first_tower":1,"tier3":1},
      "seen":{"goblin":1},"totalKills":420,"totalGold":900,"fame":640,
      "legacy":{"b_gold":1,"b_wall":1,"b_castle":1,"h_hp":1},"migrated":2,
      "bestRec":{"plains":{"castle":300,"kills":40,"night":5}},"flawless":3,
      "settings":{"music":True,"sfx":True},"lastBf":"plains","kinds":{"choke":1,"high":1}
    }
    old_run={
      "bf":"plains","night":3,"endless":False,"gold":150,"weapon":"great","perks":{"archer":1},
      "castleHP":220,"kills":30,"goldEarned":400,"heroLv":4,"heroXp":20,"heroUp":{"dmg":1},
      "awaken":False,"pending":0,"leg":{},"mut":None,
      "buildings":[{"id":"plains-0","type":"tower","tier":2,"branch":None},
                   {"id":"plains-4","type":"wall","tier":1,"branch":None},
                   {"id":"plains-2","type":"mill","tier":1,"branch":None}]
    }
    pg.evaluate("""([m,r])=>{ localStorage.clear();
      localStorage.setItem('kg_meta_v1', JSON.stringify(m));
      localStorage.setItem('kg_run_v2', JSON.stringify(r)); }""",[old_meta,old_run])
    pg.reload(); pg.wait_for_timeout(700)
    meta=pg.evaluate("()=>({fame:G.meta.fame, ach:Object.keys(G.meta.ach), cleared:G.meta.cleared, legacy:Object.keys(G.meta.legacy), best:G.meta.best, v2:!!localStorage.getItem('kg_meta_v2')})")
    out["meta"]=meta
    has=pg.evaluate("G.hasRun()")
    pg.click("#btnContinue"); pg.wait_for_timeout(600)
    st=pg.evaluate("KG.state()")
    out["run"]={"has":has,"screen":st["screen"],"bf":st["bf"],"night":st["night"],
                "built":[(x["id"],x["type"],x["tier"]) for x in st["slots"] if x["type"]],
                "castleLv":st["castleLv"],"castle":st["castle"],"gold":st["gold"]}
    out["errors"]=errs[:4]
    print(json.dumps(out,ensure_ascii=False,indent=1))
    # 새 저장이 v2 키로 쓰이는지
    pg.evaluate("G.saveMeta()")
    print("metaV2 written:", pg.evaluate("!!localStorage.getItem('kg_meta_v2')"))
    ctx.close(); b.close()
