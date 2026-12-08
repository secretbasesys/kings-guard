import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
S="/workspace/work/kings-guard/shots/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files","--autoplay-policy=no-user-gesture-required"])
    pg=b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs=[]
    pg.on("pageerror",lambda e:errs.append("PE:"+str(e)))
    pg.on("console",lambda m: errs.append("C:"+m.text) if m.type=="error" else None)
    pg.goto(URL); pg.wait_for_timeout(800)
    # 전장 선택 → 첫 전장 intro (무기 5종)
    pg.tap("#btnNew"); pg.wait_for_timeout(400)
    pg.tap(".map-card"); pg.wait_for_timeout(500)
    print("weapon cards", pg.evaluate("document.querySelectorAll('.weapon-card').length"))
    pg.screenshot(path=S+"v14_intro_weapons.png")
    # 유산 화면
    pg.evaluate("G.meta.fame=900; G.meta.legacy={}; G.saveMeta(); G.S.screen='legacy'; UI.onState()"); pg.wait_for_timeout(400)
    print("legacy nodes", pg.evaluate("document.querySelectorAll('.lg-node').length"))
    pg.screenshot(path=S+"v14_legacy.png", full_page=False)
    # 도감: 적 탭
    pg.evaluate("G.S.screen='codex'; UI.onState()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('#codexTabs .tab')[0].click()"); pg.wait_for_timeout(300)
    print("codex foes", pg.evaluate("document.querySelectorAll('#codexBody .codex-item').length"))
    pg.screenshot(path=S+"v14_codex_foes.png")
    # 도감: 건물 탭(분기 8종)
    pg.evaluate("document.querySelectorAll('#codexTabs .tab')[1].click()"); pg.wait_for_timeout(300)
    print("codex buildings", pg.evaluate("document.querySelectorAll('#codexBody .codex-item').length"))
    pg.screenshot(path=S+"v14_codex_buildings.png")
    # 업적
    pg.evaluate("document.querySelectorAll('#codexTabs .tab')[3].click()"); pg.wait_for_timeout(300)
    print("ach rows", pg.evaluate("document.querySelectorAll('#codexBody .codex-item').length"))
    # 특전 화면
    pg.evaluate("KG.debug.newRun('plains','sword'); G.S.screen='perk'; UI.onState()"); pg.wait_for_timeout(300)
    print("perk cards", pg.evaluate("document.querySelectorAll('#sc-perk .perk-card').length"))
    pg.screenshot(path=S+"v14_perk.png")
    print("errors", errs[:5])
    b.close()
