#!/usr/bin/env python3
"""킹스 가드 캠페인 밸런스 봇: 낮 건설 → 밤 자동 플레이 → 아침, 전장 3개 완주 시도"""
import json, sys, os
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"

BUILD_JS = """
(() => {
  const S = G.S;
  const pri = ['tower','mill','barracks','wall','tower','wall','barracks','tower'];
  const order = S.slots.map(s => s.id);
  let acted = 0;
  // 건설 먼저 (빈 자리부터)
  for (const id of order) {
    const slot = S.slots.find(s => s.id === id);
    if (!slot || slot.b) continue;
    for (const t of pri) {
      if (G.build(id, t)) { acted++; break; }
    }
  }
  // 그 다음 업그레이드
  for (const s of S.slots) {
    if (!s.b) continue;
    if (s.b.tier < 3) { if (G.upgrade(s.id)) acted++; }
  }
  // 3단계 분기
  for (const s of S.slots) {
    if (!s.b || s.b.tier < 3 || s.b.branch) continue;
    if (s.b.type === 'tower') G.branch(s.id, Math.random() < 0.5 ? 'flame' : 'sniper');
    if (s.b.type === 'barracks') G.branch(s.id, Math.random() < 0.5 ? 'heavy' : 'spear');
  }
  UI.onState();
  return acted;
})()
"""


def play_campaign(pg, bf, max_nights=9, skill=True, log=print):
    pg.evaluate("KG.debug.newRun('%s','sword')" % bf)
    results = []
    for night in range(1, max_nights + 1):
        st = pg.evaluate("KG.state()")
        if st["screen"] in ("defeat", "clear"):
            break
        built = pg.evaluate(BUILD_JS)
        gold0 = pg.evaluate("KG.state().gold")
        pg.evaluate("KG.debug.night()")
        st2 = pg.evaluate("KG.debug.autoplay(300, %s)" % ("true" if skill else "false"))
        results.append({
            "night": night, "built": built, "gold_before": gold0,
            "castle": st2["castle"]["hp"], "kills": st2["nightKills"],
            "screen": st2["screen"], "enemies": st2["enemies"],
            "buildings": [(s["type"], s["tier"], s["branch"]) for s in st2["slots"] if s["type"]],
        })
        log("  night %d: castle %d/%d kills %d screen %s buildings %d" % (
            night, st2["castle"]["hp"], st2["castle"]["max"], st2["nightKills"], st2["screen"],
            len([s for s in st2["slots"] if s["type"]])))
        if st2["screen"] == "defeat":
            break
        if st2["screen"] == "dawn":
            pg.evaluate("UI.onState(); document.getElementById('btnDawnNext').click()")
            pg.wait_for_timeout(60)
            # 특전이 있으면 첫 카드
            if pg.evaluate("G.S.screen") == "perk":
                pg.evaluate("document.querySelector('.perk-card').click()")
                pg.wait_for_timeout(60)
        elif st2["screen"] == "clear":
            break
    return results


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--allow-file-access-from-files"])
        pg = b.new_page(viewport={"width": 390, "height": 844})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append("C:" + m.text) if m.type == "error" else None)
        pg.goto(URL)
        pg.wait_for_timeout(500)
        for bf in ["plains", "bridges", "fortress"]:
            print("==", bf)
            res = play_campaign(pg, bf)
            print("  result:", res[-1]["screen"] if res else "none", "nights", len(res))
        # 무한 밤
        print("== endless")
        res = play_campaign(pg, "endless", max_nights=12)
        print("  endless nights:", len(res), "last screen", res[-1]["screen"] if res else "-")
        print("errors:", errs[:8])
        b.close()


main()
