#!/usr/bin/env python3
"""킹스 가드 탭 정확도 자동 검증.

4해상도에서 8개 건설 자리 각각에 중심·±10·±20px 지터를 준 실제 포인터 다운/업을
보내고 (40ms 유지, 누르는 동안 3~5px 흔들림) 건설 시트가 열리는 비율을 측정한다.
같은 탭이 히어로를 움직였는지도 함께 잰다.

사용: python3 tap_test.py [결과json]
"""
import json, os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                      "/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/chrome/chrome-linux64/chrome"
URL = "file:///workspace/downloads/kings-guard.html#qa"
OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/work/kings-guard/tap_report.json"

# 중심 + 상하좌우 ±10, ±20 (CSS px)
OFFSETS = [(0, 0),
           (-10, 0), (10, 0), (0, -10), (0, 10),
           (-20, 0), (20, 0), (0, -20), (0, 20)]

JITTER = [(1.4, 2.2), (-2.6, 1.1), (2.1, -2.4), (-1.2, -2.9)]  # 3~5px 흔들림


def log(*a):
    print(*a, flush=True)


def box(pg):
    return pg.eval_on_selector("#game", "el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}")


def view(pg):
    return pg.evaluate("R.view()")


def shot(pg, w, h, off):
    b = box(pg)
    v = view(pg)
    return b["x"] + v["ox"] + w * v["S"] + off[0], b["y"] + v["oy"] + h * v["S"] + off[1]


def hold_tap(pg, x, y, hold=40):
    """실제 탭: down → 3~5px 흔들림 → up."""
    pg.mouse.move(x, y)
    pg.mouse.down()
    for i, (jx, jy) in enumerate(JITTER):
        pg.mouse.move(x + jx, y + jy)
        pg.wait_for_timeout(max(6, hold // 5))
    pg.mouse.up()
    pg.wait_for_timeout(90)


def sheet_open(pg, which):
    return pg.evaluate("(id)=>!document.getElementById(id).classList.contains('hidden')", which)


def close_all(pg):
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(50)
    for _ in range(6):
        if pg.evaluate("document.getElementById('shade').classList.contains('hidden')"):
            break
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(50)


def pad_geometry(pg):
    """빈 패드·건물 스프라이트의 화면 사각형이 서로 겹치지 않는지 (혼합 배치 기준)."""
    return pg.evaluate("""()=>{
      const v=R.view(), px=R.px;
      const pw=32*px, ph=15*px;          // 기초 석대(테 + 그림자) 크기
      const boxes=G.S.slots.map(s=>{
        const cx=v.ox+s.x*v.S, cy=v.oy+s.y*v.S;
        if(!s.b) return {id:s.id,kind:'pad',x:cx-pw/2,y:cy-ph/2,w:pw,h:ph};
        const spr=s.b.branch||s.b.type; const sz=SP.size(spr,px)||{w:40,h:40};
        return {id:s.id,kind:'b',x:cx-sz.w/2,y:cy-sz.h,w:sz.w,h:sz.h};
      });
      const bad=[];
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
        const a=boxes[i],b=boxes[j];
        const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
        const oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
        if(ox>1&&oy>1) bad.push([a.id,a.kind,b.id,b.kind,Math.round(ox),Math.round(oy)]);
      }
      return {bad:bad, size:[Math.round(pw),Math.round(ph)], padHalf:Math.round(pw/2)};
    }""")


def wobble_tap(pg, x, y, path, hold=30):
    """손가락이 path 만큼 흔들린 탭 (실기기 손떨림)."""
    pg.mouse.move(x, y)
    pg.mouse.down()
    for dx, dy in path:
        pg.mouse.move(x + dx, y + dy)
        pg.wait_for_timeout(hold // max(1, len(path)))
    pg.wait_for_timeout(10)
    pg.mouse.up()
    pg.wait_for_timeout(110)


WANDER = [(4, -5), (-6, 4), (-9, -7), (-3, 2), (2, 0)]   # 최대 ~11px 흔들림


def run_viewport(browser, w, h, tag, touch):
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                              has_touch=touch, is_mobile=touch)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL)
    pg.wait_for_timeout(800)
    pg.evaluate("KG.debug.newRun('plains','sword')")
    pg.evaluate("KG.debug.gold(2000)")
    pg.wait_for_timeout(200)
    slots = pg.evaluate("G.S.slots.map(s=>({id:s.id,x:s.x,y:s.y,t:!!s.b}))")
    res = {"viewport": tag, "screen": pg.evaluate("G.S.screen"), "slots": len(slots),
           "perSlot": [], "errors": errs}

    for s in slots:
        rec = {"id": s["id"], "hits": 0, "n": 0, "moved": 0, "miss": []}
        for off in OFFSETS:
            close_all(pg)
            if not pg.evaluate("document.getElementById('shade').classList.contains('hidden')"):
                close_all(pg)
            x, y = shot(pg, s["x"], s["y"], off)
            h0 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
            hold_tap(pg, x, y)
            opened = sheet_open(pg, "sheetBuild")
            h1 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
            rec["n"] += 1
            if opened:
                rec["hits"] += 1
                close_all(pg)
            else:
                rec["miss"].append(off)
                if os.environ.get("TAPDBG"):
                    log("   miss", s["id"], off,
                        pg.evaluate("([x,y])=>{const e=document.elementFromPoint(x,y);return e?e.tagName+'#'+e.id:null}", [x, y]),
                        "bldg", sheet_open(pg, "sheetBuilding"),
                        "screen", pg.evaluate("G.S.screen"),
                        "toast", pg.evaluate("document.getElementById('toast').className"))
                    close_all(pg)
            if abs(h1["x"] - h0["x"]) + abs(h1["y"] - h0["y"]) > 0.01:
                rec["moved"] += 1
            pg.wait_for_timeout(40)
        rec["rate"] = round(rec["hits"] / rec["n"], 3)
        res["perSlot"].append(rec)

    res["total"] = sum(r["hits"] for r in res["perSlot"])
    res["totalN"] = sum(r["n"] for r in res["perSlot"])
    res["rate"] = round(res["total"] / max(1, res["totalN"]), 4)
    res["movedTaps"] = sum(r["moved"] for r in res["perSlot"])

    # 건물(업그레이드) 탭도 같은 방식으로
    res["building"] = []
    for s in slots[:2]:
        pg.evaluate("(id)=>G.build(id,'tower')", s["id"])
    pg.wait_for_timeout(100)
    for s in slots[:2]:
        rec = {"id": s["id"], "hits": 0, "n": 0}
        for off in OFFSETS:
            close_all(pg)
            x, y = shot(pg, s["x"], s["y"] - 12, off)
            hold_tap(pg, x, y)
            rec["n"] += 1
            if sheet_open(pg, "sheetBuilding"):
                rec["hits"] += 1
                close_all(pg)
            pg.wait_for_timeout(30)
        rec["rate"] = round(rec["hits"] / rec["n"], 3)
        res["building"].append(rec)

    # 실기기 손떨림 탭(최대 ~11px 흔들림): 전 슬롯 성공해야 한다
    pg.evaluate("()=>{G.S.slots.forEach(s=>{s.b=null});return 1}")
    pg.wait_for_timeout(80)
    wob = {"hits": 0, "n": 0, "moved": 0, "miss": []}
    for s in slots:
        x, y = shot(pg, s["x"], s["y"], (0, 0))
        h0 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
        wobble_tap(pg, x, y, WANDER)
        h1 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
        wob["n"] += 1
        if sheet_open(pg, "sheetBuild"):
            wob["hits"] += 1
            close_all(pg)
        else:
            wob["miss"].append(s["id"])
            close_all(pg)
        if abs(h1["x"] - h0["x"]) + abs(h1["y"] - h0["y"]) > 0.01:
            wob["moved"] += 1
        pg.wait_for_timeout(40)
    res["wobble"] = wob

    # 성채 탭: 성채 업그레이드 시트가 열려야 한다
    pg.evaluate("()=>{G.S.slots.forEach(s=>{s.b=null});return 1}")
    cx, cy = shot(pg, 0, 0, (0, 0))
    cs = pg.evaluate("({...D.CASTLE})")
    hitC = 0
    for off in OFFSETS:
        close_all(pg)
        x, y = shot(pg, cs["x"], cs["y"] - 26, off)
        hold_tap(pg, x, y)
        if sheet_open(pg, "sheetCastle"):
            hitC += 1
            close_all(pg)
        pg.wait_for_timeout(30)
    res["castle"] = {"hits": hitC, "n": len(OFFSETS), "rate": round(hitC / len(OFFSETS), 3)}

    # 네 전장 전 슬롯 중심 탭
    res["fields"] = []
    for bf in ["plains", "bridges", "fortress", "frost"]:
        pg.evaluate("(bf)=>{KG.debug.newRun(bf,'sword');KG.debug.gold(5000);}", bf)
        pg.wait_for_timeout(160)
        fl = pg.evaluate("G.S.slots.map(s=>({id:s.id,x:s.x,y:s.y}))")
        hit = 0
        miss = []
        for s in fl:
            close_all(pg)
            x, y = shot(pg, s["x"], s["y"], (0, 0))
            hold_tap(pg, x, y)
            if sheet_open(pg, "sheetBuild"):
                hit += 1
                close_all(pg)
            else:
                miss.append(s["id"])
            pg.wait_for_timeout(30)
        res["fields"].append({"bf": bf, "n": len(fl), "hits": hit, "miss": miss})
        log("   field", bf, hit, "/", len(fl), miss[:3])

    # 길게 눌린 탭(600ms, 안 움직임): 시트가 열려야 한다
    x, y = shot(pg, slots[0]["x"], slots[0]["y"], (0, 0))
    pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(600); pg.mouse.up(); pg.wait_for_timeout(120)
    res["longPress"] = sheet_open(pg, "sheetBuild")
    close_all(pg)

    # 진짜 드래그(80px): 시트는 안 열리고 히어로가 움직여야 한다
    h0 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
    x, y = shot(pg, slots[0]["x"], slots[0]["y"], (0, 0))
    pg.mouse.move(x, y); pg.mouse.down()
    for i in range(8):
        pg.mouse.move(x, y + (i + 1) * 10)
        pg.wait_for_timeout(30)
    pg.mouse.up(); pg.wait_for_timeout(150)
    h1 = pg.evaluate("({x:G.S.hero.x,y:G.S.hero.y})")
    res["drag"] = {"sheet": sheet_open(pg, "sheetBuild"),
                   "heroMoved": round(abs(h1["x"] - h0["x"]) + abs(h1["y"] - h0["y"]), 1)}
    close_all(pg)

    # 시트 닫기: 바 탭 / 닫기 버튼
    x, y = shot(pg, slots[0]["x"], slots[0]["y"], (0, 0))
    hold_tap(pg, x, y)
    o1 = sheet_open(pg, "sheetBuild")
    sgx, sgy = shot(pg, 500, 120, (0, 0))      # 시트 바같 위쪽
    pg.mouse.click(sgx, sgy)
    pg.wait_for_timeout(120)
    o2 = sheet_open(pg, "sheetBuild")
    built_now = pg.evaluate("G.S.slots.filter(s=>!!s.b).length")
    hold_tap(pg, x, y)
    pg.click("#sheetBuild .close-sheet")
    pg.wait_for_timeout(120)
    o3 = sheet_open(pg, "sheetBuild")
    res["close"] = {"open": o1, "shadeClosed": not o2, "builtByShade": built_now,
                    "btnClosed": not o3}

    # 밤에는 시트가 안 열리고 토스트만
    pg.evaluate("KG.debug.night()")
    pg.wait_for_timeout(250)
    x, y = shot(pg, slots[1]["x"], slots[1]["y"], (0, 0))
    hold_tap(pg, x, y)
    res["night"] = {"sheet": sheet_open(pg, "sheetBuild"),
                    "toast": pg.evaluate("document.getElementById('toast').textContent"),
                    "toastOn": pg.evaluate("!document.getElementById('toast').classList.contains('hidden')")}
    pg.evaluate("KG.debug.newRun('plains','sword')")
    pg.evaluate("KG.debug.gold(3000)")
    pg.wait_for_timeout(250)

    # 패드·건물이 서로 겹치지 않는지 (전부 빈 상태 / 번갈아 지은 상태)
    res["padGeo"] = pad_geometry(pg)
    pg.evaluate("""()=>{const t=['tower','arcane','mortar','wall','barracks','mill','forge'];
      G.S.slots.forEach((s,i)=>{s.b=null;KG.debug.build(s.id,t[i%t.length])});return 1}""")
    pg.wait_for_timeout(80)
    res["padGeoMixed"] = pad_geometry(pg)
    ctx.close()
    return res


def main():
    out = []
    VPS = [(320, 568, "320x568", True), (360, 640, "360x640", True),
           (390, 844, "390x844", True), (1280, 800, "1280x800", False),
           (844, 390, "844x390", True)]
    only = os.environ.get("VPSET", "")
    if only:
        VPS = [v for v in VPS if v[2] in only.split(",")]
    for w, h, tag, touch in VPS:
        log("=====", tag)
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROME,
                                  args=["--no-sandbox", "--allow-file-access-from-files",
                                        "--autoplay-policy=no-user-gesture-required"])
            r = run_viewport(b, w, h, tag, touch)
            b.close()
        log(" rate", r["rate"], r["total"], "/", r["totalN"], "moved", r["movedTaps"],
            "perSlot", [(x["id"], x["rate"]) for x in r["perSlot"]],
            "building", [(x["id"], x["rate"]) for x in r["building"]],
            "wobble", r["wobble"]["hits"], "/", r["wobble"]["n"], "miss", r["wobble"]["miss"],
            "longPress", r["longPress"], "drag", r["drag"],
            "padGeo", r["padGeo"]["bad"], r["padGeo"]["size"],
            "mixed", r["padGeoMixed"]["bad"],
            "close", r["close"], "night", r["night"])
        out.append(r)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w").write(json.dumps(out, ensure_ascii=False, indent=1))
    ok = all(r["rate"] == 1.0 and r["movedTaps"] == 0 and r["castle"]["rate"] == 1.0
             and all(f["hits"] == f["n"] for f in r["fields"])
             and r["wobble"]["hits"] == r["wobble"]["n"]
             and r["wobble"]["moved"] == 0 and r["longPress"] and r["drag"]["sheet"] is False
             and r["drag"]["heroMoved"] > 5
             and r["close"]["open"] and r["close"]["shadeClosed"] and r["close"]["btnClosed"]
             and r["night"]["sheet"] is False and r["night"]["toastOn"]
             and not r["padGeo"]["bad"] and not r["padGeoMixed"]["bad"]
             and all(x["rate"] == 1.0 for x in r["building"]) for r in out)
    log("TAP 100% ALL" if ok else "TAP FAIL")


main()
