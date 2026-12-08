#!/usr/bin/env python3
"""해상도별 아레나 기하(스케일·px·원점)와 HUD/밤시작 버튼/성채 박스를 잰다.
배치칸 좌표 설계용. 출력은 JSON.
"""
import os, json, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file://" + (sys.argv[1] if len(sys.argv) > 1 else "/workspace/downloads/kings-guard.html") + "#qa"

JS = """() => {
  const v = R.view(), b = document.getElementById('game').getBoundingClientRect();
  const rr = (id) => { const e = document.getElementById(id); if (!e) return null;
    const r = e.getBoundingClientRect();
    if (getComputedStyle(e).display === 'none') return null;
    return {x: r.x - b.x, y: r.y - b.y, w: r.width, h: r.height}; };
  const cs = SP.size('castle', R.px);
  return {
    cw: v.w, ch: v.h, S: v.S, px: R.px, ox: v.ox, oy: v.oy,
    castle: {w: cs.w, h: cs.h, cx: v.ox + D.CASTLE.x * v.S, cy: v.oy + (D.CASTLE.y + 34) * v.S},
    hud: rr('hud'), night: rr('btnNight'), coach: rr('coach'), strip: rr('topstrip'),
    dock: rr('dock'), stage: rr('stage'), game: rr('game')
  };
}"""


def main():
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME,
                             args=["--no-sandbox", "--allow-file-access-from-files",
                                   "--autoplay-policy=no-user-gesture-required"])
        for w, h, tag, touch in [(320, 568, "320x568", True), (360, 640, "360x640", True),
                                 (390, 844, "390x844", True), (1280, 800, "1280x800", False),
                                 (844, 390, "844x390", True)]:
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                                has_touch=touch, is_mobile=touch)
            pg = ctx.new_page()
            pg.goto(URL); pg.wait_for_timeout(700)
            pg.evaluate("KG.debug.newRun('plains','sword')")
            pg.wait_for_timeout(250)
            r = pg.evaluate(JS)
            out[tag] = r
            print(tag, json.dumps(r, ensure_ascii=False))
            ctx.close()
        b.close()
    open("/workspace/work/kings-guard/slot_probe.json", "w").write(json.dumps(out, ensure_ascii=False, indent=1))


main()
