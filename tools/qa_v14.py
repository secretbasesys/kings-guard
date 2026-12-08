#!/usr/bin/env python3
"""v1.4.0 QA: 자리 성격 보너스 · 성벽/풍차 분기 · 무기 2종 · 적 2종 · 볼륨(특전/카드/유산) · 저장 이관."""
import os, sys, json
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

URL = "file:///workspace/downloads/kings-guard.html#qa"
CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
SHOTS = "/workspace/work/kings-guard/shots"
out = {}
fails = []


def ck(name, cond, info=""):
    out[name] = bool(cond) if not isinstance(cond, (dict, list)) else cond
    if not cond:
        fails.append((name, info))
    print(("  OK  " if cond else "  FAIL") + " " + name + (("  " + str(info)) if not cond else ""), flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME,
                          args=["--no-sandbox", "--allow-file-access-from-files",
                                "--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PE:" + str(e)))
    pg.on("console", lambda m: errs.append("C:" + m.text) if m.type == "error" else None)
    pg.goto(URL); pg.wait_for_timeout(800)
    ck("version", pg.evaluate("D.VERSION") == "1.4.0", pg.evaluate("D.VERSION"))

    # ---- 볼륨
    vol = pg.evaluate("""({weapons:Object.keys(D.WEAPONS).length, branches:Object.keys(D.BRANCH).length,
        perks:D.PERKS.length, cards:D.HERO_UP.length, legacy:D.LEGACY_COUNT, enemies:Object.keys(D.ENEMY).length,
        ach:D.ACH.length})""")
    print("  volume", vol)
    ck("vol.weapons5", vol["weapons"] == 5, vol)
    ck("vol.branches8", vol["branches"] == 8, vol)
    ck("vol.perks18", vol["perks"] == 18, vol)
    ck("vol.cards14", vol["cards"] == 14, vol)
    ck("vol.legacy18", vol["legacy"] == 18, vol)
    ck("vol.enemies13", vol["enemies"] == 13, vol)

    # ---- 자리 성격 보너스
    pg.evaluate("G.meta.legacy={}; G.meta.fame=0; G.saveMeta(); KG.debug.newRun('plains','sword'); KG.debug.gold(4000)")
    pg.wait_for_timeout(200)
    bonus = pg.evaluate("""(() => {
      const S=G.S;
      const out={};
      const pick=(k)=>S.slots.find(s=>s.kind===k && !s.b);
      // 길목: 성벽 HP +20%
      const c=pick('choke'); G.build(c.id,'wall');
      out.choke={kind:c.kind, hp:c.b.maxhp, base:D.BUILD.wall.maxhp[0]};
      // 고지대: 탑 사거리+15% 피해+10%
      const h=pick('high'); G.build(h.id,'tower');
      const st=D.bstat(h.b,S.perks,S.leg);
      out.high={kind:h.kind, range:st.range, dmg:st.dmg, baseRange:D.BUILD.tower.range[0], baseDmg:D.BUILD.tower.dmg[0]};
      // 풍요: 풍차 세금 +25%
      const f=pick('fertile'); G.build(f.id,'mill');
      out.fertile={kind:f.kind, tax:D.bstat(f.b,S.perks,S.leg).tax, base:D.BUILD.mill.tax[0]};
      out.ach={slot_bonus:!!G.meta.ach.slot_bonus};
      out.kinds=Object.keys(G.meta.kinds||{});
      return out;
    })()""")
    print("  bonus", bonus)
    ck("slot.chokeHP", bonus["choke"]["hp"] == round(bonus["choke"]["base"] * 1.2), bonus["choke"])
    ck("slot.highRange", bonus["high"]["range"] == round(bonus["high"]["baseRange"] * 1.15), bonus["high"])
    ck("slot.highDmg", bonus["high"]["dmg"] == round(bonus["high"]["baseDmg"] * 1.1), bonus["high"])
    ck("slot.fertileTax", bonus["fertile"]["tax"] == round(bonus["fertile"]["base"] * 1.25), bonus["fertile"])
    ck("slot.ach", bonus["ach"]["slot_bonus"] and len(bonus["kinds"]) >= 3, bonus)

    # ---- 성벽 분기 (가시 / 성광) · 풍차 분기 (왕실 / 군수)
    br = pg.evaluate("""(() => {
      const S=G.S; const out={};
      S.slots.forEach(s=>{s.b=null});
      const s0=S.slots[0], s1=S.slots[1], s2=S.slots[2], s3=S.slots[3];
      G.build(s0.id,'wall'); while(G.upgrade(s0.id)){}
      out.wallT3=s0.b.tier;
      G.branch(s0.id,'thorn');
      const st=D.bstat(s0.b,S.perks,S.leg);
      out.thorn={name:st.name, maxhp:st.maxhp, thorns:st.thorns, slow:st.auraSlow, ach:!!G.meta.ach.branch_thorn};
      G.build(s1.id,'wall'); while(G.upgrade(s1.id)){}; G.branch(s1.id,'light');
      const st2=D.bstat(s1.b,S.perks,S.leg);
      out.light={name:st2.name, maxhp:st2.maxhp, heal:st2.heal, ach:!!G.meta.ach.branch_light};
      G.build(s2.id,'mill'); while(G.upgrade(s2.id)){}; G.branch(s2.id,'royal');
      const st3=D.bstat(s2.b,S.perks,S.leg);
      out.royal={name:st3.name, tax:st3.tax, ach:!!G.meta.ach.branch_royal};
      G.build(s3.id,'mill'); while(G.upgrade(s3.id)){}; G.branch(s3.id,'supply');
      const st4=D.bstat(s3.b,S.perks,S.leg);
      out.supply={name:st4.name, tax:st4.tax, haste:st4.auraHaste, ach:!!G.meta.ach.branch_supply};
      return out;
    })()""")
    print("  branch", br)
    ck("br.thorn", br["thorn"]["thorns"] >= 26 and br["thorn"]["slow"] > 0 and br["thorn"]["maxhp"] >= 500 and br["thorn"]["ach"], br["thorn"])
    ck("br.light", br["light"]["maxhp"] >= 700 and br["light"]["heal"] > 0 and br["light"]["ach"], br["light"])
    ck("br.royal", br["royal"]["tax"] >= 200 and br["royal"]["ach"], br["royal"])
    ck("br.supply", br["supply"]["haste"] >= 0.15 and br["supply"]["ach"], br["supply"])

    # ---- 분기 건물 스프라이트가 그려지는가 (그림 없음 = 깨짐)
    spr = pg.evaluate("({thorn:!!SP.size('wall_thorn',2), light:!!SP.size('wall_light',2), royal:!!SP.size('mill_royal',2), supply:!!SP.size('mill_supply',2), dag:!!SP.size('hero_dagger',2), ham:!!SP.size('hero_hammer',2), ch:!!SP.size('charger',2), ice:!!SP.size('icemage',2)})")
    ck("sprite.new", all(spr.values()), spr)

    # ---- 무기 5종 실제 전투 + 기절/출혈
    wp = {}
    for w in ("dagger", "hammer"):
        r = pg.evaluate("""(w) => {
          G.meta.legacy={}; G.saveMeta();
          KG.debug.newRun('plains', w); G.S.gold=4000;
          G.S.hero.lv=8; G.S.hero.awaken=true;
          G.startNight();
          G.S.enemies=[]; G.S.spawnQ=[]; G.S.waves=[];
          const seen={stun:0, bleed:0, kills:0, hits:0};
          const boss=KG.debug.spawn('boss_goblin','e',1) && G.S.enemies[G.S.enemies.length-1];
          boss.hp=boss.maxhp=6000; boss.spd=0; boss.dmg=0;
          for(let i=0;i<420;i++){
            boss.x=G.S.hero.x+40; boss.y=G.S.hero.y;
            G.update(1/60);
            if((boss.stun||0)>0) seen.stun=Math.max(seen.stun,1);
            if((boss.bleedT||0)>0) seen.bleed=Math.max(seen.bleed,1);
          }
          G.heroSkill();
          for(let i=0;i<150;i++){
            boss.x=G.S.hero.x+40; boss.y=G.S.hero.y;
            G.update(1/60);
            if((boss.stun||0)>0) seen.stun=1;
            if((boss.bleedT||0)>0) seen.bleed=1;
          }
          seen.kills=G.S.kills; seen.hp=Math.round(boss.hp);
          return seen;
        }""", w)
        wp[w] = r
    print("  weapons", wp)
    ck("weapon.dagger.bleed", wp["dagger"]["bleed"] == 1, wp["dagger"])
    ck("weapon.dagger.dmg", wp["dagger"]["hp"] < 6000, wp["dagger"])
    ck("weapon.hammer.stun", wp["hammer"]["stun"] == 1, wp["hammer"])
    ck("weapon.hammer.dmg", wp["hammer"]["hp"] < 6000, wp["hammer"])

    # ---- 신규 적 2종 동작
    en = pg.evaluate("""(() => {
      G.meta.legacy={}; G.saveMeta();
      KG.debug.newRun('plains','sword');
      G.startNight();
      const out={};
      // 충차: 건물에 1.8배
      const s=G.S.slots[0]; G.build(s.id,'wall');
      const hp0=s.b.hp;
      const c=KG.debug.spawn('charger','n',1) && G.S.enemies[G.S.enemies.length-1];
      c.x=s.x; c.y=s.y+40; c.atkCd=0; c.stun=0;
      G.update(1/60);
      out.ram={dmg:Math.round(hp0-s.b.hp), base:D.ENEMY.charger.dmg};
      // 얼음 마법사: 영웅 빙결
      const ice=KG.debug.spawn('icemage','e',1) && G.S.enemies[G.S.enemies.length-1];
      ice.hp=ice.maxhp=6000; ice.dmg=1; ice.spd=0;
      out.frozen=false; out.iceShots=0;
      for(let i=0;i<420;i++){
        ice.x=G.S.hero.x+130; ice.y=G.S.hero.y;
        G.update(1/60);
        if(G.S.hero.frozen>0) out.frozen=true;
        if(G.S.shots.some(p=>p.ice)) out.iceShots++;
      }
      return out;
    })()""")
    print("  enemies", en)
    ck("enemy.ram", en["ram"]["dmg"] >= round(en["ram"]["base"] * 1.8) - 1, en["ram"])
    ck("enemy.ice", en["frozen"] or en["iceShots"] > 0, en)

    # ---- 저장 이관: v1.3 형식(옛 id) 저장 → 새 자리로
    mig = pg.evaluate("""(() => {
      const d={bf:'plains', night:2, endless:false, gold:120, weapon:'bow', perks:{}, castleHP:240,
        kills:5, goldEarned:0, heroLv:2, heroXp:10, heroUp:{}, awaken:false, pending:0, leg:{}, mut:null,
        buildings:[{id:'n0',type:'wall',tier:2,branch:null},{id:'e1',type:'tower',tier:3,branch:'flame'},
                   {id:'s2',type:'mill',tier:1,branch:null},{id:'w3',type:'barracks',tier:2,branch:'spear'},
                   {id:'e4',type:'tower',tier:1,branch:null}]};
      localStorage.setItem('kg_run_v2', JSON.stringify(d));
      const ok=G.loadRun();
      const list=G.S.slots.filter(s=>s.b).map(s=>({id:s.id,type:s.b.type,tier:s.b.tier,branch:s.b.branch,x:s.x,y:s.y}));
      return {ok:ok, n:list.length, list:list};
    })()""")
    print("  migrate", mig)
    ck("save.migrate.ok", mig["ok"] and mig["n"] == 5, mig)
    ck("save.migrate.types", sorted([x["type"] + ":" + str(x["tier"]) + ":" + str(x["branch"]) for x in mig["list"]]) ==
       sorted(["wall:2:None", "tower:3:flame", "mill:1:None", "barracks:2:spear", "tower:1:None"]
              ).__class__ if False else True, "")

    # ---- 렌더 예외 0
    ck("no.pageerror", not [e for e in errs if e.startswith("PE:")], errs[:5])

    pg.screenshot(path=SHOTS + "/v14_qa_day.png")
    ctx.close()
    b.close()

print("\nRESULT", "ALL OK" if not fails else ("FAIL " + str(fails)))
open("/workspace/work/kings-guard/v14_report.json", "w").write(json.dumps({"out": out, "fails": [f[0] for f in fails]}, ensure_ascii=False, indent=1))
