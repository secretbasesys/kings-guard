#!/usr/bin/env python3
"""렌더 안정성 스트레스: 모든 무기 × 모든 전장 × 보스 × 무한 변형 × 화염탑.
- 실시간 rAF로 장시간 돌리며 pageerror/console.error 0
- 캔버스 픽셀 샘플 해시가 계속 변하는지(화면이 멈추지 않는지)
- R.drawError() 없음, transform 누적(회오리) 재발 없음
"""
import os, sys, json, hashlib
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


def run_case(b, name, setup_js, seconds=7.0, samples=8):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PE:" + str(e)))
    pg.on("console", lambda m: errs.append("CE:" + m.text) if m.type == "error" else None)
    pg.goto(URL)
    pg.wait_for_timeout(700)
    pg.evaluate(setup_js)
    pg.wait_for_timeout(500)
    hashes = []
    for i in range(samples):
        hashes.append(pg.evaluate(HASH_JS))
        pg.wait_for_timeout(int(seconds * 1000 / samples))
    state = pg.evaluate("""({drawe: P = (typeof R!=='undefined' && R.drawError) ? String(R.drawError()||'') : 'na',
        kg: String(window.__kgErr||''), kgu: String(window.__kgUpdateErr||''), screen: G.S.screen,
        enemies: G.S.enemies.length, fps: R.fps})""")
    uniq = len(set(hashes))
    result[name] = {"hashes": hashes, "uniq": uniq, "errors": errs[:4], "state": state}
    ok = uniq >= max(2, samples - 1) and not errs and state["drawe"] in ("", "null", "na") and not state["kg"]
    if not ok:
        problems.append((name, uniq, errs[:3], state))
    print(("  OK  " if ok else "  FAIL") + " " + name + " uniq=%d/%d errors=%d %s" % (uniq, samples, len(errs), state["screen"]), flush=True)
    ctx.close()


def setup(bf, weapon, towers="flame"):
    return """() => {
      localStorage.clear();
      KG.debug.newRun('%s', '%s');
      G.meta.legacy={}; G.saveMeta();
      G.S.gold = 9000;
      const kinds=['tower','tower','barracks','mill','tower','mill','tower','barracks'];
      G.S.slots.forEach((s,i)=>{
        if(!s) return;
        G.build(s.id, kinds[i%%kinds.length]);
      });
      G.S.slots.forEach(s=>{ if(s.b && s.b.type==='tower'){ while(G.upgrade(s.id)){} G.branch(s.id,'%s'); } });
      G.S.slots.forEach(s=>{ if(s.b && s.b.type==='barracks'){ while(G.upgrade(s.id)){} G.branch(s.id, Math.random()<0.5?'heavy':'spear'); } });
      G.S.hero.lv = 8; G.S.hero.awaken = true; G.S.hero.up = {dmg:3,aspeed:3,vital:3,crit:2,lifesteal:2,reflect:2,fury:1};
      G.S.perks = {oil:1, banner:1, drill:1, frosttrap:1, luck:1, spin:1};
      G.startNight();
      UI.onState();
      return 1;
    }""" % (bf, weapon, towers)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME,
                          args=["--no-sandbox", "--allow-file-access-from-files",
                                "--autoplay-policy=no-user-gesture-required"])
    for w in ["sword", "great", "bow", "dagger", "hammer"]:
        run_case(b, "plains/" + w + "/flame", setup("plains", w, "flame"), 6.0, 6)
    for w in ["sword", "dagger", "hammer"]:
        run_case(b, "frost/" + w + "/sniper", setup("frost", w, "sniper"), 6.0, 6)
    run_case(b, "bridges/hammer/flame", setup("bridges", "hammer", "flame"), 6.0, 6)
    run_case(b, "fortress/bow/flame", setup("fortress", "bow", "flame"), 6.0, 6)
    # 보스 4종 + 서리 거인 노바
    for boss in ["boss_goblin", "boss_troll", "boss_knight", "boss_frost"]:
        run_case(b, "boss/" + boss, """() => {
          localStorage.clear();
          KG.debug.newRun('plains','hammer'); G.S.gold=9000;
          G.S.slots.forEach((s,i)=>{ G.build(s.id, i%%3===0?'tower':'wall'); });
          G.S.slots.forEach(s=>{ if(s.b&&s.b.type==='tower'){ while(G.upgrade(s.id)){} G.branch(s.id,'flame'); } });
          G.startNight();
          G.S.enemies=[]; G.S.spawnQ=[]; G.S.waves=[];
          const e=KG.debug.spawn('%s','n',1) && G.S.enemies[0];
          e.hp=e.maxhp=9000; e.spd=20; e.dmg=1;
          G.S.boss=e;
          return 1;
        }""" % boss, 8.0, 6)
    # 무한 밤 변형 3종
    for mut in ["fog", "golden", "twin"]:
        run_case(b, "mut/" + mut, """() => {
          localStorage.clear();
          KG.debug.newRun('endless','dagger'); G.S.gold=9000; G.S.night=%d;
          G.S.slots.forEach((s,i)=>{ G.build(s.id, i%%2?'tower':'mill'); });
          G.S.slots.forEach(s=>{ if(s.b&&s.b.type==='tower'){ while(G.upgrade(s.id)){} G.branch(s.id,'sniper'); } });
          G.startNight();
          return 1;
        }""" % {"fog": 10, "golden": 20, "twin": 30}[mut], 6.0, 6)
    b.close()

print("\nRESULT", "ALL OK" if not problems else ("FAIL " + str(problems)))
open("/workspace/work/kings-guard/render_stress.json", "w").write(json.dumps({"result": result, "problems": [p[0] for p in problems]}, ensure_ascii=False, indent=1))
