#!/usr/bin/env python3
"""킹스 가드 v1.1 실입력 E2E: 4해상도.
- 타이틀→전장→낮 건설(슬롯 8개 뚜렷이)→밤 실드래그/키 전투→아침→업그레이드→보스 클리어
- 추가 검사: 아레나 세로 비율 / 슬롯·성채 비겹침 / 보스 HP바·업적 토스트 비겹침
"""
import json, os, sys, math
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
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


def view(pg):
    return pg.evaluate("R.view()")


def world_to_screen(pg, wx, wy):
    b = box(pg)
    v = view(pg)
    return b["x"] + v["ox"] + wx * v["S"], b["y"] + v["oy"] + wy * v["S"]


def tap_world(pg, wx, wy, hold=60):
    x, y = world_to_screen(pg, wx, wy)
    pg.mouse.move(x, y)
    pg.mouse.down()
    pg.wait_for_timeout(hold)
    pg.mouse.up()
    pg.wait_for_timeout(220)


def drag_toward(pg, tx, ty, ms=420):
    b = box(pg)
    cx, cy = b["x"] + b["w"] / 2, b["y"] + b["h"] * 0.6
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


def rect(pg, sel):
    return pg.evaluate("""(s)=>{const el=document.querySelector(s);if(!el)return null;
      const r=el.getBoundingClientRect();const cs=getComputedStyle(el);
      if(cs.display==='none'||el.classList.contains('hidden'))return null;
      return {x:r.x,y:r.y,w:r.width,h:r.height}}""", sel)


def hit(a, b):
    if not a or not b:
        return False
    return not (a["x"] + a["w"] <= b["x"] + 1 or b["x"] + b["w"] <= a["x"] + 1 or
                a["y"] + a["h"] <= b["y"] + 1 or b["y"] + b["h"] <= a["y"] + 1)


def slot_geometry(pg):
    """슬롯 간·성채와의 화면상 겹침 계산 (건물 폭 기준)."""
    return pg.evaluate("""()=>{
      const v=R.view(), px=R.px;
      const castle=SP.size('castle',px);
      const out={slots:[],overlaps:[],castleTop:0};
      const cw=castle.w, chh=castle.h;
      const cX=v.ox+D.CASTLE.x*v.S, cY=v.oy+(D.CASTLE.y+34)*v.S;
      out.castleTop=cY-chh;
      const boxes=G.S.slots.map(s=>{
        const spr=s.b? (s.b.branch||s.b.type) : 'tower1';
        const sz=SP.size(spr,px)||{w:40,h:40};
        const cx=v.ox+s.x*v.S, cy=v.oy+s.y*v.S;
        return {id:s.id,type:s.b?s.b.type:'empty',x:cx-sz.w/2,y:cy-sz.h,w:sz.w,h:sz.h};
      });
      out.slots=boxes;
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
        const a=boxes[i],b=boxes[j];
        const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
        const oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
        if(ox>2&&oy>2) out.overlaps.push([a.id,b.id,Math.round(ox),Math.round(oy)]);
      }
      // 성채 사각형과 슬롯 겹침
      const cb={x:cX-cw/2,y:cY-chh,w:cw,h:chh};
      out.castleOverlaps=[];
      boxes.forEach(b=>{
        const ox=Math.min(b.x+b.w,cb.x+cb.w)-Math.max(b.x,cb.x);
        const oy=Math.min(b.y+b.h,cb.y+cb.h)-Math.max(b.y,cb.y);
        if(ox>2&&oy>2) out.castleOverlaps.push([b.id,Math.round(ox),Math.round(oy)]);
      });
      // 화면 안에 들어오는지
      out.offscreen=boxes.filter(b=>b.x< -2||b.x+b.w>v.w+2||b.y< -60||b.y+b.h>v.h+2).map(b=>b.id);
      return out;
    }""")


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
    b = box(pg)
    res["steps"]["arena"] = {"w": round(b["w"]), "h": round(b["h"]), "ratio": round(b["h"] / b["w"], 2)}
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_04_day.png")

    # 2) 낮: 실제 탭으로 8칸 전부 건설 (종류 순환)
    kinds = ["wall", "tower", "arcane", "mortar", "barracks", "mill", "forge"]
    built = []
    for i, slot in enumerate(st["slots"]):
        kind = kinds[i % len(kinds)]
        tap_world(pg, slot["x"], slot["y"])
        vis = pg.evaluate("!document.getElementById('sheetBuild').classList.contains('hidden')")
        if not vis:
            built.append((slot["id"], "no-sheet"))
            continue
        if i == 0:
            pg.screenshot(path=f"{SHOTS}/e2e_{tag}_05_buildsheet.png")
        order = {"wall": 1, "tower": 2, "arcane": 3, "mortar": 4, "barracks": 5, "mill": 6, "forge": 7}
        pg.click(f"#buildGrid .build-card:nth-child({order[kind]})")
        pg.wait_for_timeout(180)
        built.append((slot["id"], kind))
        pg.evaluate("KG.debug.gold(600)")
    res["steps"]["built"] = built
    st = state(pg)
    res["steps"]["built_state"] = [(x["id"], x["type"]) for x in st["slots"] if x["type"]]
    geo = slot_geometry(pg)
    res["steps"]["slot_overlaps"] = geo["overlaps"]
    res["steps"]["castle_overlaps"] = geo["castleOverlaps"]
    res["steps"]["offscreen_slots"] = geo["offscreen"]
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_06_built.png")

    # 3) 밤 시작 → 실제 드래그 이동 + 스킬
    pg.click("#btnNight")
    pg.wait_for_timeout(2600)
    res["steps"]["night"] = state(pg)["isNight"]
    h0 = state(pg)["hero"]
    for i in range(16):
        e = nearest_enemy(pg)
        if not e:
            pg.wait_for_timeout(400)
            continue
        tx, ty = world_to_screen(pg, e["x"], e["y"])
        drag_toward(pg, tx, ty, 380)
        if i % 2 == 0:
            pg.click("#btnSkill")
        if state(pg)["kills"] >= 2:
            break
    st = state(pg)
    res["steps"]["hero_moved"] = round(math.hypot(st["hero"]["x"] - h0["x"], st["hero"]["y"] - h0["y"]))
    res["steps"]["kills_after_real_input"] = st["kills"]
    res["steps"]["skill_cd"] = round(st["hero"]["skillCd"], 2)
    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_07_night.png")

    # 4) 아침 정산
    pg.evaluate("KG.debug.autoplay(300)")
    pg.wait_for_timeout(400)
    res["steps"]["dawn_screen"] = pg.evaluate("G.S.screen")
    if pg.evaluate("G.S.screen") == "dawn":
        pg.screenshot(path=f"{SHOTS}/e2e_{tag}_08_dawn.png")
        pg.click("#btnDawnNext"); pg.wait_for_timeout(350)
        # 영웅 강화(레벨업 3택) → 왕국 특전 순서로 모두 소화한다
        seq = []
        for _ in range(10):
            sc = pg.evaluate("G.S.screen")
            if sc == "lvlup":
                n = pg.evaluate("document.querySelectorAll('#lvlList .perk-card').length")
                seq.append("lvlup:%d" % n)
                if n == 0: break
                if "lvlup" not in str(res["steps"].get("shot")):
                    pg.screenshot(path=f"{SHOTS}/e2e_{tag}_09_lvlup.png")
                    res["steps"]["shot"] = "lvlup"
                pg.evaluate("document.querySelector('#lvlList .perk-card').click()")
                pg.wait_for_timeout(220)
            elif sc == "perk":
                n = pg.evaluate("document.querySelectorAll('#sc-perk .perk-card').length")
                seq.append("perk:%d" % n)
                pg.screenshot(path=f"{SHOTS}/e2e_{tag}_09_perk.png")
                pg.evaluate("document.querySelector('#sc-perk .perk-card').click()")
                pg.wait_for_timeout(280)
            else:
                break
        res["steps"]["growth_flow"] = seq
        res["steps"]["perk_screen"] = "lvlup" if any(x.startswith("lvlup") for x in seq) else "perk"
        res["steps"]["day2"] = pg.evaluate("G.S.screen")
        res["steps"]["hero_lv"] = state(pg)["hero"]["lv"]
        res["steps"]["gold_after_dawn"] = state(pg)["gold"]

        # 5) 업그레이드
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

        # 5-2) 성채를 직접 눌러 업그레이드 (실터치)
        st3 = state(pg)
        pg.evaluate("KG.debug.gold(400)")
        cstat = pg.evaluate("({...D.CASTLE})")
        tap_world(pg, cstat["x"], cstat["y"] - 24)
        cvis = pg.evaluate("!document.getElementById('sheetCastle').classList.contains('hidden')")
        res["steps"]["castle_sheet"] = cvis
        if cvis:
            lv0 = state(pg)["castleLv"]
            pg.click("#btnCastleUp")
            pg.wait_for_timeout(320)
            res["steps"]["castle_lv"] = [lv0, state(pg)["castleLv"]]
            pg.screenshot(path=f"{SHOTS}/e2e_{tag}_10b_castle.png")
            pg.evaluate("document.getElementById('shade').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")

    # 6) 보스 밤 → 업적 토스트 + 보스 HP 바 동시 표시 검사
    pg.evaluate("KG.debug.jump('plains',5); KG.debug.gold(3000)")
    pg.evaluate("""()=>{const t=['tower','arcane','mortar','wall','barracks','mill','forge'];
      G.S.slots.forEach((s,i)=>KG.debug.build(s.id,t[i%t.length]));
      G.S.slots.forEach(s=>{if(s.b){while(G.upgrade(s.id)){}}});return 1}""")
    pg.click("#btnNight"); pg.wait_for_timeout(1200)
    boss = None
    for i in range(26):
        st = pg.evaluate("KG.debug.autoplay(6)")
        if st.get("boss"):
            boss = st["boss"]; break
        if st["screen"] in ("defeat",):
            break
    res["steps"]["boss_spawned"] = boss
    if boss:
        pg.evaluate("UI.toast('업적 달성 · 한 밤의 학살자');UI.bossBanner('고블린 족장')")
        pg.wait_for_timeout(200)
        bb = rect(pg, "#bossbar")
        tt = rect(pg, "#toast")
        res["steps"]["boss_bar"] = bb
        res["steps"]["toast"] = tt
        res["steps"]["boss_toast_overlap"] = hit(bb, tt)
        pg.screenshot(path=f"{SHOTS}/e2e_{tag}_11_boss.png")
        for i in range(6):
            e = nearest_enemy(pg)
            if not e:
                break
            tx, ty = world_to_screen(pg, e["x"], e["y"])
            drag_toward(pg, tx, ty, 300)
            if i % 2 == 0:
                pg.click("#btnSkill")
    st = pg.evaluate("KG.debug.autoplay(240)")
    res["steps"]["boss_clear"] = st["screen"]
    res["steps"]["boss_castle"] = st["castle"]["hp"]
    if st["screen"] == "clear":
        pg.screenshot(path=f"{SHOTS}/e2e_{tag}_12_clear.png")

    # 7) 성능 · 오버플로 · 콘솔
    pg.evaluate("KG.debug.jump('plains',4); KG.debug.gold(2000)")
    pg.evaluate("""()=>{const t=['tower','arcane','mortar','wall','barracks','mill','forge'];
      G.S.slots.forEach((s,i)=>KG.debug.build(s.id,t[i%t.length]));return 1}""")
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
        VPS = [(390, 844, "390x844", True), (360, 640, "360x640", True),
               (1280, 800, "1280x800", False), (844, 390, "844x390", True)]
        only = os.environ.get("VPSET", "")
        if only:
            VPS = [v for v in VPS if v[2] in only.split(",")]
        for w, h, tag, touch in VPS:
            log("=====", tag)
            r = play_viewport(b, w, h, tag, touch)
            log(json.dumps({k: v for k, v in r.items() if k != "overflow"}, ensure_ascii=False))
            log(" overflow:", r["overflow"])
            results.append(r)
        b.close()
    open("/workspace/work/kings-guard/e2e_report.json", "w").write(json.dumps(results, ensure_ascii=False, indent=1))
    ok = all(not r["errors"] and r["steps"].get("boss_clear") == "clear"
             and not r["steps"].get("slot_overlaps") and not r["steps"].get("castle_overlaps")
             and r["steps"].get("boss_toast_overlap") is False for r in results)
    log("ALL CLEAR" if ok else "CHECK NEEDED")


main()
