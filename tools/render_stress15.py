#!/usr/bin/env python3
"""v1.5.0 렌더 스트레스: 건물 7종 × 3단계 × 분기 14 × 전장 4 × 무기 5 × 보스 4.
- pageerror / console.error 0
- 캔버스 해시가 계속 변함(정지·회전 없음)
- 성채 3단계, 마법/박격포/대장간 연출 포함
"""
import os, sys, json
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

URL = "file:///workspace/downloads/kings-guard.html#qa"
CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
HASH_JS = """() => {
  const c = document.getElementById('game');
  const g = c.getContext('2d');
  const w = c.width, h = c.height;
  const d = g.getImageData(0, 0, w, h).data;
  let hsh = 2166136261;
  for (let i = 0; i < d.length; i += 4099) { hsh ^= d[i]; hsh = (hsh * 16777619) >>> 0; }
  return hsh;
}"""

result = {}
problems = []


def run_case(b, name, setup_js, seconds=6.0, samples=6):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PE:" + str(e)))
    pg.on("console", lambda m: errs.append("CE:" + m.text) if m.type == "error" else None)
    pg.goto(URL)
    pg.wait_for_timeout(700)
    try:
        pg.evaluate(setup_js)
    except Exception as e:
        errs.append("SETUP:" + str(e)[:200])
    pg.wait_for_timeout(400)
    hashes = []
    for i in range(samples):
        try:
            hashes.append(pg.evaluate(HASH_JS))
        except Exception as e:
            errs.append("HASH:" + str(e)[:120])
        pg.wait_for_timeout(int(seconds * 1000 / samples))
    state = pg.evaluate("""() => ({drawe: String((typeof R!=='undefined' && R.drawError) ? (R.drawError()||'') : 'na'),
        kg: String(window.__kgErr||''), kgu: String(window.__kgUpdateErr||''), screen: G.S.screen,
        enemies: G.S.enemies.length, fps: R.fps, castleLv: G.S.castle.lv})""")
    uniq = len(set(hashes))
    result[name] = {"uniq": uniq, "errors": errs[:4], "state": state}
    ok = uniq >= max(2, samples - 1) and not errs and state["drawe"] in ("", "null", "na") and not state["kg"] and not state["kgu"]
    if not ok:
        problems.append((name, uniq, errs[:3], state))
    print(("  OK  " if ok else "  FAIL") + " " + name + " uniq=%d/%d errors=%d fps=%.0f %s" %
          (uniq, samples, len(errs), state["fps"] or 0, state["screen"]), flush=True)
    ctx.close()


def setup(bf, weapon, branches, tier=4, castle_lv=3):
    br = ",".join(["'%s'" % x for x in branches])
    return """() => {
      localStorage.clear();
      KG.debug.newRun('%s', '%s');
      G.meta.legacy={}; G.saveMeta();
      G.S.gold = 99999;
      const kinds = ['tower','arcane','mortar','wall','barracks','mill','forge'];
      const brs = [%s];
      G.S.slots.forEach((s,i)=>{
        const t = kinds[i %% kinds.length];
        if (!s.b) G.build(s.id, t);
        const b = s.b;
        while (b.tier < %d && G.upgrade(s.id)) {}
        const br = brs[i %% brs.length];
        if (br && D.BRANCH[br] && D.BRANCH[br].of === b.type) G.branch(s.id, br);
      });
      for (let i=0;i<%d;i++) G.upgradeCastle();
      G.S.hero.lv = 8; G.S.hero.awaken = true;
      G.S.hero.up = {dmg:3,aspeed:3,vital:3,crit:2,lifesteal:2,reflect:2,fury:1};
      G.S.perks = {oil:1, banner:1, drill:1, frosttrap:1, luck:1, spin:1};
      G.startNight();
      KG.debug.spawn('orc','',4); KG.debug.spawn('garcher','',2); KG.debug.spawn('charger','',2);
      UI.onState();
      return 1;
    }""" % (bf, weapon, br, tier, max(0, castle_lv - 1))


BRANCHES = ["flame", "sniper", "heavy", "spear", "ice", "bolt", "quake", "canister",
            "thorn", "light", "royal", "supply", "warforge", "sanctuary"]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME,
                          args=["--no-sandbox", "--allow-file-access-from-files",
                                "--autoplay-policy=no-user-gesture-required"])
    for w in ["sword", "great", "bow", "dagger", "hammer"]:
        run_case(b, "plains/" + w + "/all7", setup("plains", w, BRANCHES), 5.0, 5)
    for bf in ["bridges", "fortress", "frost"]:
        run_case(b, bf + "/sword/all7", setup(bf, "sword", BRANCHES), 5.0, 5)
        run_case(b, bf + "/hammer/all7", setup(bf, "hammer", BRANCHES[::-1]), 5.0, 5)
    # 단계별: 1단계만, 3단계 분기 직전, 4단계
    for tier in [1, 2, 3]:
        run_case(b, "tier%d/plains" % tier, setup("plains", "sword", [], tier=tier, castle_lv=1), 4.0, 4)
    # 성채 1단계
    run_case(b, "castle1/plains", setup("plains", "bow", BRANCHES, 3, 1), 4.0, 4)
    # 보스 4종
    for boss in ["boss_goblin", "boss_troll", "boss_knight", "boss_frost"]:
        run_case(b, "boss/" + boss, """() => {
          localStorage.clear();
          KG.debug.newRun('plains','hammer'); G.S.gold=99999;
          G.S.slots.forEach((s,i)=>{ G.build(s.id, i%%3===0?'arcane':(i%%3===1?'mortar':'forge')); });
          G.S.slots.forEach(s=>{ if(s.b){ while(G.upgrade(s.id)){} } });
          G.S.slots.forEach(s=>{ if(s.b&&s.b.type==='arcane') G.branch(s.id,'bolt');
                                  if(s.b&&s.b.type==='mortar') G.branch(s.id,'quake');
                                  if(s.b&&s.b.type==='forge') G.branch(s.id,'sanctuary'); });
          G.startNight();
          G.S.enemies=[]; G.S.spawnQ=[]; G.S.waves=[];
          const e=KG.debug.spawn('%s','',1) && G.S.enemies[0];
          e.hp=e.maxhp=9000; e.spd=20; e.dmg=1;
          G.S.boss=e;
          return 1;
        }""" % boss, 7.0, 6)
    b.close()

print("\nRESULT", "ALL OK" if not problems else ("FAIL " + str(problems)[:600]))
open("/workspace/work/kings-guard/render_stress.json", "w").write(
    json.dumps({"result": result, "problems": [p[0] for p in problems]}, ensure_ascii=False, indent=1))
