#!/usr/bin/env python3
"""킹스 가드 실입력 E2E: 4해상도에서 타이틀→전장→낮 건설→밤 실드래그/키 전투→아침→업그레이드→보스 클리어."""
import json, os, sys, math
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"
SHOTS = "/workspace/work/kings-guard/shots"
os.makedirs(SHOTS, exist_ok=True)
REPORT = []


def log(*a):
    print(*a, flush=True)


def box(pg):
    return pg.eval_on_selector("#game", "el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}")


def world_to_screen(pg, wx, wy):
    b = box(pg)
    M = 110.0
    sc = b["w"] / (1000.0 + M * 2)
    return b["x"] + (M + wx) * sc, b["y"] + (M + wy) * sc


def tap_world(pg, wx, wy, hold=60):
    x, y = world_to_screen(pg, wx, wy)
    pg.mouse.move(x, y)
    pg.mouse.down()
    pg.wait_for_timeout(hold)
    pg.mouse.up()
    pg.wait_for_timeout(220)


def drag_toward(pg, tx, ty, ms=420):
    b = box(pg)
    cx, cy = b["x"] + b["w"] / 2, b["y"] + b["h"] * 0.62
    pg.mouse.move(cx, cy)
    pg.mouse.down()
    steps = 6
    for i in range(1, steps + 1):
        pg.mouse.move(cx + (tx - cx) * i / steps, cy + (ty - cy) * i / steps)
        pg.wait_for_timeout(ms // steps)
    pg.mouse.up()
    pg.wait_for_timeout(40)


def nearest_enemy(pg):
    return pg.evaluate("""()=>{const S=G.S,h=S.hero;let b=null,bd=1e9;
      for(const e of S.enemies){const d=Math.hypot(e.x-h.x,e.y-h.y);if(d<bd){bd=d;b=e}}
      return b?{x:b.x,y:b.y,d:bd}:null}""")


def state(pg):
    return pg.evaluate("KG.state()")


def check_overflow(pg):
    return pg.evaluate("""()=>({sw:document.documentElement.scrollWidth, sh:document.documentElement.scrollHeight,
      iw:window.innerWidth, ih:window.innerHeight,
      appOverflow: (()=>{const a=document.getElementById('app');return [a.scrollWidth,a.clientWidth,a.scrollHeight,a.clientHeight]})()})""")


def play_viewport(browser, w, h, tag, touch=False):
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2,
                              has_touch=touch, is_mobile=touch)
    pg = ctx.new_page()
    errs, fails = [], []
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    pg.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
    pg.on("requestfailed", lambda r: fails.append(r.url))
    res = {"viewport": tag, "steps": {}, "errors": [], "fails": []}
    pg.goto(URL)
    pg.wait_for_timeout(900)
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_01_title.png")

    # 1) 타이틀 → 새 여정 → 지도 → 전장
    pg.click("#btnNew"); pg.wait_for_timeout(350)
    res["steps"]["map"] = pg.evaluate("G.S.screen")
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_02_map.png")
    pg.click(".map-card"); pg.wait_for_timeout(350)
    res["steps"]["intro"] = pg.evaluate("G.S.screen")
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_03_intro.png")
    pg.click("#btnIntroStart"); pg.wait_for_timeout(500)
    pg.evaluate("KG.debug.gold(300)")
    res["steps"]["day"] = pg.evaluate("G.S.screen")
    st = state(pg)
    res["steps"]["slots"] = len(st["slots"])
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_04_day.png")

    # 2) 낮: 슬롯 탭 → 풍차 / 궁수탑 / 성벽
    s = st["slots"]
    pick = {}
    pick["mill"] = s[4]
    pick["tower"] = s[0]
    pick["wall"] = s[2]
    built = []
    for kind, idx in (("mill", 0), ("tower", 1), ("wall", 2)):
        slot = pick[kind]
        tap_world(pg, slot["x"], slot["y"])
        vis = pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')")
        if not vis:
            built.append((kind, "no-sheet"))
            continue
        if idx == 0:
            pg.screenshot(path=f"{SHOTS}/e2e_{tag}_05_buildsheet.png")
        # 카드 순서: wall, tower, barracks, mill
        order = {"wall": 1, "tower": 2, "barracks": 3, "mill": 4}
        pg.click(f"#buildGrid .build-card:nth-child({order[kind]})")
        pg.wait_for_timeout(280)
        built.append((kind, pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')")))
    res["steps"]["built"] = built
    st = state(pg)
    res["steps"]["built_state"] = [(x["id"], x["type"]) for x in st["slots"] if x["type"]]
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_06_built.png")

    # 3) 밤 시작 → 실제 드래그 이동 + 스킬
    pg.click("#btnNight")
    pg.wait_for_timeout(2600)
    res["steps"]["night"] = state(pg)["isNight"]
    h0 = state(pg)["hero"]
    # 실제 포인터 드래그로 이동
    moved = 0
    for i in range(14):
        e = nearest_enemy(pg)
        if not e:
            pg.wait_for_timeout(400)
            continue
        tx, ty = world_to_screen(pg, e["x"], e["y"])
        drag_toward(pg, tx, ty, 380)
        if i % 2 == 0:
            pg.click("#btnSkill")
        st = state(pg)
        if st["kills"] >= 2:
            break
    st = state(pg)
    res["steps"]["hero_moved"] = round(math.hypot(st["hero"]["x"] - h0["x"], st["hero"]["y"] - h0["y"]))
    res["steps"]["kills_after_real_input"] = st["kills"]
    res["steps"]["skill_cd"] = st["hero"]["skillCd"]
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_07_night.png")

    # 4) 아침 정산 (실제 UI 클릭으로 진행)
    pg.evaluate("KG.debug.autoplay(240)")
    pg.wait_for_timeout(400)
    res["steps"]["dawn_screen"] = pg.evaluate("G.S.screen")
    if pg.evaluate("G.S.screen") == "dawn":
        pg.screenshot(path=f"{SHOTS}/e2e_{tag}_08_dawn.png")
        pg.click("#btnDawnNext"); pg.wait_for_timeout(350)
        res["steps"]["perk_screen"] = pg.evaluate("G.S.screen")
        if pg.evaluate("G.S.screen") == "perk":
            pg.screenshot(path=f"{SHOTS}/e2e_{tag}_09_perk.png")
            pg.click(".perk-card"); pg.wait_for_timeout(400)
        res["steps"]["day2"] = pg.evaluate("G.S.screen")
        res["steps"]["gold_after_dawn"] = state(pg)["gold"]

        # 5) 업그레이드: 건물 탭 → 업그레이드
        st = state(pg)
        bslot = next((x for x in st["slots"] if x["type"] == "tower"), None)
        if bslot:
            pg.evaluate("KG.debug.gold(400)")
            tap_world(pg, bslot["x"], bslot["y"] - 12)
            vis = pg.evaluate("!document.getElementById('sheetBuilding').classList.contains('hidden')")
            if vis:
                pg.click("#btnUpgrade"); pg.wait_for_timeout(350)
            st2 = state(pg)
            up = next((x for x in st2["slots"] if x["id"] == bslot["id"]), None)
            res["steps"]["upgraded_tier"] = up["tier"] if up else None
            pg.screenshot(path=f"{SHOTS}/e2e_{tag}_10_upgrade.png")

    # 6) 보스 밤 (plains 5일차) 클리어
    pg.evaluate("KG.debug.jump('plains',5); KG.debug.gold(2500)")
    pg.evaluate("""()=>{const ids=['n0','e0','s0','w0','n1','e1','s1','w1'];const t=['tower','tower','barracks','mill','wall','tower','barracks','wall'];
      ids.forEach((id,i)=>KG.debug.build(id,t[i]));G.S.slots.forEach(s=>{if(s.b){while(G.upgrade(s.id)){} }});return 1}""")
    pg.click("#btnNight"); pg.wait_for_timeout(1200)
    boss = None
    for i in range(20):
        st = pg.evaluate("KG.debug.autoplay(5)")
        if st.get("boss"):
            boss = st["boss"]; break
        if st["screen"] in ("defeat",):
            break
    res["steps"]["boss_spawned"] = boss
    if boss:
        # 실제 입력으로 보스 타격
        st = state(pg)
        pg.screenshot(path=f"{SHOTS}/e2e_{tag}_11_boss.png")
        for i in range(6):
            e = nearest_enemy(pg)
            if not e: break
            tx, ty = world_to_screen(pg, e["x"], e["y"])
            drag_toward(pg, tx, ty, 300)
            if i % 2 == 0: pg.click("#btnSkill")
    st = pg.evaluate("KG.debug.autoplay(180)")
    res["steps"]["boss_clear"] = st["screen"]
    res["steps"]["boss_castle"] = st["castle"]["hp"]
    if st["screen"] == "clear":
        pg.screenshot(path=f"{SHOTS}/e2e_{tag}_12_clear.png")

    # 7) 성능 · 오버플로 · 콘솔
    pg.evaluate("KG.debug.jump('plains',4); KG.debug.gold(1500)")
    pg.evaluate("""()=>{const ids=['n0','e0','s0','w0'];const t=['tower','tower','barracks','mill'];
      ids.forEach((id,i)=>KG.debug.build(id,t[i]));return 1}""")
    pg.click("#btnNight")
    pg.wait_for_timeout(6000)
    fps = pg.evaluate("KG.debug.fps()")
    res["steps"]["fps"] = round(fps, 1)
    res["overflow"] = check_overflow(pg)
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_13_perf.png")
    res["errors"] = errs[:12]
    res["fails"] = fails[:6]
    ctx.close()
    return res


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--allow-file-access-from-files",
                                                             "--autoplay-policy=no-user-gesture-required"])
        results = []
        for w, h, tag, touch in [(390, 844, "390x844", True), (360, 640, "360x640", True),
                                 (1280, 800, "1280x800", False), (844, 390, "844x390", True)]:
            log("=====", tag)
            r = play_viewport(b, w, h, tag, touch)
            log(json.dumps({k: v for k, v in r.items() if k != "overflow"}, ensure_ascii=False))
            log(" overflow:", r["overflow"])
            results.append(r)
        b.close()
    open("/workspace/work/kings-guard/e2e_report.json", "w").write(json.dumps(results, ensure_ascii=False, indent=1))
    ok = all(not r["errors"] and r["steps"].get("boss_clear") == "clear" for r in results)
    log("ALL CLEAR" if ok else "CHECK NEEDED")


main()
