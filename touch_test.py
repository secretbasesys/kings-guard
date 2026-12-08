#!/usr/bin/env python3
"""실제 터치 입력(터치스크린 탭 + CDP 터치 시퀀스)으로 건설 자리 탭이 열리는지 확인."""
import os, sys, json
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"


def box(pg):
    return pg.eval_on_selector("#game", "el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y}}")


def screen(pg, wx, wy):
    b = box(pg); v = pg.evaluate("R.view()")
    return b["x"] + v["ox"] + wx * v["S"], b["y"] + v["oy"] + wy * v["S"]


def touch_seq(cdp, x, y, path, hold=40):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart",
                                          "touchPoints": [{"x": x, "y": y, "id": 1}]})
    for dx, dy in path:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove",
                                             "touchPoints": [{"x": x + dx, "y": y + dy, "id": 1}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def touch_flow(pg, cdp, slots):
    """실터치로 건설 → 업그레이드 → 바깥 탭 닫기 전체 흐름."""
    out = {}
    s = slots[0]
    x, y = screen(pg, s["x"], s["y"])
    pg.touchscreen.tap(x, y); pg.wait_for_timeout(150)
    out["sheet"] = pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')")
    # 시트가 열린 직후(빠르게) 카드 터치
    card = pg.query_selector("#buildGrid .build-card:nth-child(2)")
    cb = card.bounding_box()
    pg.touchscreen.tap(cb["x"] + cb["width"] / 2, cb["y"] + cb["height"] / 2)
    pg.wait_for_timeout(200)
    out["built"] = pg.evaluate("(id)=>!!G.S.slots.find(s=>s.id===id).b", s["id"])
    out["sheetClosed"] = not pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')")
    # 건물 터치 → 업그레이드 시트
    pg.evaluate("KG.debug.gold(400)")
    pg.touchscreen.tap(x, y - 30); pg.wait_for_timeout(180)
    out["bldgSheet"] = pg.evaluate("!document.getElementById('sheetBuilding').classList.contains('hidden')")
    if out["bldgSheet"]:
        ub = pg.query_selector("#btnUpgrade").bounding_box()
        pg.touchscreen.tap(ub["x"] + ub["width"] / 2, ub["y"] + ub["height"] / 2)
        pg.wait_for_timeout(220)
        out["tier"] = pg.evaluate("(id)=>G.S.slots.find(s=>s.id===id).b.tier", s["id"])
        out["upSheetClosed"] = not pg.evaluate("!document.getElementById('sheetBuilding').classList.contains('hidden')")
    # 바깥(위쪽 여백) 터치로 닫기
    pg.touchscreen.tap(x, y); pg.wait_for_timeout(150)
    out["reopen"] = pg.evaluate("!document.getElementById('sheetBuilding').classList.contains('hidden')")
    pg.touchscreen.tap(200, 120); pg.wait_for_timeout(150)
    out["closedByOutside"] = not pg.evaluate("!document.getElementById('sheetBuilding').classList.contains('hidden')") \
        and not pg.evaluate("!document.getElementById('shade').classList.contains('hidden')")
    return out


def main():
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME,
                              args=["--no-sandbox", "--disable-dev-shm-usage",
                                    "--allow-file-access-from-files",
                                    "--autoplay-policy=no-user-gesture-required"])
        for w, h, tag in [(390, 844, "390x844"), (320, 568, "320x568")]:
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2,
                                has_touch=True, is_mobile=True)
            pg = ctx.new_page()
            pg.goto(URL); pg.wait_for_timeout(800)
            pg.evaluate("KG.debug.newRun('plains','sword')")
            pg.evaluate("KG.debug.gold(3000)"); pg.wait_for_timeout(200)
            slots = pg.evaluate("G.S.slots.map(s=>({id:s.id,x:s.x,y:s.y}))")
            cdp = ctx.new_cdp_session(pg)
            r = {"instant": 0, "drift": 0, "n": len(slots), "heroMoved": 0}
            for s in slots:
                x, y = screen(pg, s["x"], s["y"])
                h0 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
                pg.touchscreen.tap(x, y)          # 0ms 실터치 탭
                pg.wait_for_timeout(120)
                if pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')"):
                    r["instant"] += 1
                    pg.keyboard.press("Escape"); pg.wait_for_timeout(60)
                h1 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
                if abs(h1["x"] - h0["x"]) + abs(h1["y"] - h0["y"]) > 0.01:
                    r["heroMoved"] += 1
            # 손가락이 미끄러진 터치 (12px)
            for s in slots:
                x, y = screen(pg, s["x"], s["y"])
                touch_seq(cdp, x, y, [(3, 4), (6, -3), (9, 2), (12, 0)])
                pg.wait_for_timeout(140)
                if pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')"):
                    r["drift"] += 1
                    pg.keyboard.press("Escape"); pg.wait_for_timeout(60)
            # 실터치로 건설·업그레이드·닫기 흐름
            out[tag + "_flow"] = touch_flow(pg, cdp, slots)
            out[tag] = r
            ctx.close()
        b.close()
    print(json.dumps(out, ensure_ascii=False))
    ok = all(v["instant"] == v["n"] and v["drift"] == v["n"] and v["heroMoved"] == 0
             for k, v in out.items() if not k.endswith("_flow"))
    for k, v in out.items():
        if not k.endswith("_flow"):
            continue
        ok = ok and v["sheet"] and v["built"] and v["sheetClosed"] and v["bldgSheet"] \
            and v.get("tier") == 2 and v["upSheetClosed"] and v["reopen"] and v["closedByOutside"]
    print("TOUCH 100% OK" if ok else "TOUCH FAIL")


main()
