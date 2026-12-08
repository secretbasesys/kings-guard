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
  const pri = ['tower','mill','barracks','wall','tower','wall','barracks','tower'];
  const order = S.slots.map(s => s.id);
  let acted = 0;
  for (const id of order) {
    const slot = S.slots.find(s => s.id === id);
    if (!slot || slot.b) continue;
    for (const t of pri) { if (G.build(id, t)) { acted++; break; } }
  }
  // 분기 → 업그레이드(유산 4단계까지)
  for (let pass = 0; pass < 2; pass++) {
    for (const s of S.slots) {
      if (!s.b) continue;
      if (s.b.tier >= 3 && !s.b.branch) {
        if (s.b.type === 'tower') G.branch(s.id, Math.random() < 0.5 ? 'flame' : 'sniper');
        if (s.b.type === 'barracks') G.branch(s.id, Math.random() < 0.5 ? 'heavy' : 'spear');
      }
      while (s.b.tier < (G.S.leg.b_t4 ? 4 : 3)) { if (!G.upgrade(s.id)) break; acted++; }
    }
  }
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
