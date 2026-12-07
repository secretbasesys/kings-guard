#!/usr/bin/env python3
"""빠른 시각 점검: 낮/밤/보스 화면을 지정 해상도로 캡처."""
import sys, json
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"
SHOTS = "/workspace/work/kings-guard/shots"


def main():
    sizes = [(390, 844, "390x844"), (360, 640, "360x640"), (1280, 800, "1280x800"), (844, 390, "844x390")]
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--allow-file-access-from-files"])
        for w, h, tag in sizes:
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=3 if w < 500 else 2,
                                has_touch=w < 500, is_mobile=w < 500)
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.goto(URL); pg.wait_for_timeout(700)
            pg.evaluate("KG.debug.newRun('plains','sword')")
            pg.evaluate("KG.debug.gold(3000)")
            pg.evaluate("""()=>{const t=['wall','tower','barracks','mill','tower','mill','tower','barracks'];
              G.S.slots.forEach((s,i)=>KG.debug.build(s.id,t[i%8]));
              G.S.slots.forEach(s=>{if(s.b){while(G.upgrade(s.id)){}}});return 1}""")
            pg.wait_for_timeout(600)
            pg.screenshot(path=f"{SHOTS}/v11_{tag}_day.png")
            pg.evaluate("KG.debug.toDay()")
            pg.evaluate("KG.debug.startNight()"); pg.wait_for_timeout(3000)
            pg.screenshot(path=f"{SHOTS}/v11_{tag}_night.png")
            # 보스 밤: 실제 진행으로 보스 등장 → 업적 토스트 + HP 바
            pg.evaluate("KG.debug.jump('plains',5); KG.debug.gold(3000)")
            pg.evaluate("""()=>{const t=['wall','tower','barracks','mill','tower','mill','tower','barracks'];
              G.S.slots.forEach((s,i)=>KG.debug.build(s.id,t[i%8]));
              G.S.slots.forEach(s=>{if(s.b){while(G.upgrade(s.id)){}}});return 1}""")
            pg.click("#btnNight"); pg.wait_for_timeout(900)
            for i in range(24):
                st = pg.evaluate("KG.debug.autoplay(6)")
                if st.get("boss"):
                    break
            pg.evaluate("UI.toast('업적 달성 · 한 밤의 학살자');UI.bossBanner('고블린 족장')")
            pg.wait_for_timeout(260)
            pg.screenshot(path=f"{SHOTS}/v11_{tag}_boss.png")
            print(tag, "errors:", errs[:4])
            ctx.close()
        b.close()


main()
