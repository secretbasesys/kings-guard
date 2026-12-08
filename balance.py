#!/usr/bin/env python3
"""킹스 가드 밸런스 봇: 유산 단계별(0% / 중간 / 100%) 캠페인 완주 측정.

usage: python3 balance.py [none|mid|full|all]
  none  유산 0개
  mid   초반 5개 (b_gold, b_wall, h_hp, h_boot, e_tax)
  full  12개 전부 (4단계 해금 포함) — 이때 봇은 3단계 분기 후 4단계까지 올린다
"""
import json, sys, os
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"

LEG = {
    "none": {},
    "mid": {"b_gold": 1, "b_wall": 1, "h_hp": 1, "h_boot": 1, "e_tax": 1},
    "full": {k: 1 for k in ["b_gold", "b_wall", "b_castle", "b_t4",
                            "h_hp", "h_spin", "h_boot", "h_xp",
                            "e_tax", "e_kill", "e_dawn", "e_perk"]},
}

BUILD_JS = """
(() => {
  const S = G.S;
  // v1.4.0: 자리 성격에 맞춰 짓고(kindPri), 있는 건물을 먼저 올린다(사람처럼)
  const kindPri = {
    choke: ['wall','barracks','tower','mill'],
    high: ['tower','barracks','wall','mill'],
    fertile: ['mill','tower','wall','barracks']
  };
  let acted = 0;
  const branchIt = () => {
    for (const s of S.slots) {
      if (!s.b) continue;
      if (s.b.tier >= 3 && !s.b.branch) {
        // 한 가지 정책으로: 군중엔 화염, 길목엔 중갑, 벽엔 가시, 풍차엔 왕실
        if (s.b.type === 'tower') G.branch(s.id, 'flame');
        if (s.b.type === 'barracks') G.branch(s.id, 'heavy');
        if (s.b.type === 'wall') G.branch(s.id, 'thorn');
        if (s.b.type === 'mill') G.branch(s.id, 'royal');
      }
    }
  };
  const order3 = () => S.slots.slice().sort((a, b) => {
    const w = { tower: 0, barracks: 1, wall: 2, mill: 3 };
    return (w[a.b && a.b.type] || 4) - (w[b.b && b.b.type] || 4);
  });
  const upgradeAll = () => {
    for (let pass = 0; pass < 3; pass++) {
      branchIt();
      for (const s of S.slots) {
        if (!s.b) continue;
        while (s.b.tier < (S.leg.b_t4 ? 4 : 3)) { if (!G.upgrade(s.id)) break; acted++; }
      }
    }
    branchIt();
  };
  // 4일차부터는 있던 것을 먼저 올린다 (확장 → 강화로 무게중심 이동)
  if (S.night >= 4) upgradeAll();
  // 새 자리는 밤이 갈수록 조금씩 (최대 전부)
  const cap = Math.min(S.slots.length, 2 + Math.floor(S.night * 1.5));
  let have = S.slots.filter(s => s.b).length;
  // 성채에 가까운 자리부터, 그 자리의 주력 건물 하나만 (없으면 건너뛴다)
  const primary = { choke: 'wall', high: 'tower', fertile: 'mill' };
  const order = S.slots.slice().sort((a, b) =>
    Math.hypot(a.x - 500, a.y - 500) - Math.hypot(b.x - 500, b.y - 500)).map(s => s.id);
  for (const id of order) {
    if (have >= cap) break;
    const slot = S.slots.find(s => s.id === id);
    if (!slot || slot.b) continue;
    const t = primary[slot.kind] || 'tower';
    if (G.build(id, t)) { acted++; have++; }
  }
  upgradeAll();
  UI.onState();
  return acted;
})()
"""


def resolve_screens(pg):
    """아침 → 영웅 강화(대기 수만큼) → 특전 → 다음 낮"""
    for _ in range(12):
        sc = pg.evaluate("G.S.screen")
        if sc == "lvlup":
            n = pg.evaluate("document.querySelectorAll('#lvlList .perk-card').length")
            if n:
                pg.evaluate("document.querySelector('#lvlList .perk-card').click()")
            else:
                pg.evaluate("G.S.pending=0; UI.onState()")
                pg.wait_for_timeout(40)
            pg.wait_for_timeout(80)
        elif sc == "perk":
            n = pg.evaluate("document.querySelectorAll('.perk-card').length")
            if n:
                pg.evaluate("document.querySelector('#sc-perk .perk-card').click()")
            else:
                pg.evaluate("G.nextNight(); UI.onState()")
            pg.wait_for_timeout(80)
        else:
            break


def play_campaign(pg, bf, max_nights=9, log=print):
    pg.evaluate("KG.debug.newRun('%s','sword')" % bf)
    results = []
    for night in range(1, max_nights + 1):
        st = pg.evaluate("KG.state()")
        if st["screen"] in ("defeat", "clear"):
            break
        built = pg.evaluate(BUILD_JS)
        pg.evaluate("KG.debug.night()")
        st2 = pg.evaluate("KG.debug.autoplay(300)")
        results.append({
            "night": night, "built": built,
            "castle": round(st2["castle"]["hp"]), "castle_max": st2["castle"]["max"],
            "kills": st2["nightKills"], "screen": st2["screen"],
            "lv": st2["hero"]["lv"], "up": st2["hero"]["up"], "awaken": st2["hero"]["awaken"],
            "buildings": [(s["type"], s["tier"], s["branch"]) for s in st2["slots"] if s["type"]],
            "fame": st2["fame"],
        })
        log("  night %d: castle %d/%d kills %d lv %d screen %s" % (
            night, st2["castle"]["hp"], st2["castle"]["max"], st2["nightKills"],
            st2["hero"]["lv"], st2["screen"]))
        if st2["screen"] in ("defeat", "clear"):
            break
        if st2["screen"] == "dawn":
            pg.evaluate("document.getElementById('btnDawnNext').click()")
            pg.wait_for_timeout(60)
            resolve_screens(pg)
    return results


def main():
    modes = sys.argv[1:] or ["none", "mid", "full"]
    if modes == ["all"]:
        modes = ["none", "mid", "full"]
    out = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--allow-file-access-from-files"])
        pg = b.new_page(viewport={"width": 390, "height": 844})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append("C:" + m.text) if m.type == "error" else None)
        pg.goto(URL)
        pg.wait_for_timeout(500)
        import os as _os
        seed = int(_os.environ.get("BAL_SEED", "7"))
        pg.add_init_script("(() => { let s = %d; Math.random = function(){ s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }; })()" % seed)
        print("seed", seed)
        for mode in modes:
            print("== legacy", mode)
            pg.evaluate("G.meta.legacy=%s; G.meta.fame=9999; G.saveMeta()" % json.dumps(LEG[mode]))
            out[mode] = {}
            for bf in ["plains", "bridges", "fortress", "frost"]:
                res = play_campaign(pg, bf)
                clear = bool(res) and res[-1]["screen"] == "clear"
                out[mode][bf] = {
                    "clear": clear,
                    "nights": len(res),
                    "last_castle": res[-1]["castle"] if res else None,
                    "lv": res[-1]["lv"] if res else None,
                    "awaken": res[-1]["awaken"] if res else None,
                    "fame": res[-1]["fame"] if res else None,
                }
                print("  ", bf, "clear" if clear else res[-1]["screen"] if res else "-", out[mode][bf]["last_castle"])
            res = play_campaign(pg, "endless", max_nights=12)
            out[mode]["endless"] = {"nights": len(res), "screen": res[-1]["screen"] if res else None}
            print("   endless", len(res), "nights", res[-1]["screen"] if res else "-")
        print("errors:", errs[:6])
        b.close()
    open("/workspace/work/kings-guard/balance_report.json", "w").write(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
