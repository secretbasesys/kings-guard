#!/usr/bin/env python3
"""배치칸 좌표 기하 검사 (설계 반복용, 순수 계산).

실제 게임의 아레나 크기·스케일·px 값을 그대로 써서
- 배치칸 비주얼 패드끼리 / 건물 스프라이트끼리
- 성채 스프라이트
- 밤 시작 버튼 / 상단 스트립
- 화면 밖
겹침을 5해상도에서 확인한다. e2e.py 판정과 같은 픽셀 규칙(2px 허용).

  error : 실제로 보이면 안 되는 겹침
  warn  : 패드가 밤 시작 버튼/코치 뒤로 살짝 들어가는 정도(플레이에는 지장 없음)
"""
import json, math, sys

ARENAS = {
    "320x568": dict(cw=304, ch=428, px=2, ox=-16.888888888888886, oy=45.111111111111114,
                    night=(57, 370, 190, 52), strip=(86.8, 0, 130.4, 29)),
    "360x640": dict(cw=344, ch=500, px=2, ox=-19.111111111111114, oy=58.888888888888886,
                    night=(77, 442, 190, 52), strip=(106.8, 0, 130.4, 29)),
    "390x844": dict(cw=374, ch=696, px=2, ox=-20.77777777777777, oy=140.22222222222223,
                    night=(92, 638, 190, 52), strip=(121.8, 0, 130.4, 29)),
    "1280x800": dict(cw=652, ch=652, px=3, ox=-36.22222222222223, oy=-36.22222222222223,
                     night=(231, 594, 190, 52), strip=(260.8, 0, 130.4, 29)),
    "844x390": dict(cw=378, ch=378, px=2, ox=-21, oy=-21,
                    night=(114, 330, 150, 44), strip=None),
}

SPEC = {
    "wall": (38, 0.523), "tower": (30, 1.217), "mill": (34, 1.373), "barracks": (33, 0.875),
    "flame": (30, 1.217), "sniper": (27, 2.0), "heavy": (33, 0.875), "spear": (33, 0.875),
}
CASTLE = (54, 1.074)
PAD = (32, 15)   # 배치칸 비주얼(px 배수): 가로 30*px, 세로 11*px


def box(x, y, kind, a):
    S, px, ox, oy = a["S"], a["px"], a["ox"], a["oy"]
    cx, cy = ox + x * S, oy + y * S
    if kind == "pad":
        w, h = PAD[0] * px, PAD[1] * px
        return (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
    sw, ratio = SPEC[kind]
    w, h = sw * px, sw * px * ratio
    return (cx - w / 2, cy - h, cx + w / 2, cy)


def overlap(a, b, tol=1.0):
    ox = min(a[2], b[2]) - max(a[0], b[0])
    oy = min(a[3], b[3]) - max(a[1], b[1])
    return (ox, oy) if ox > tol and oy > tol else None


def castle_box(a):
    S, px, ox, oy = a["S"], a["px"], a["ox"], a["oy"]
    w, h = CASTLE[0] * px, CASTLE[0] * px * CASTLE[1]
    cx, cy = ox + 500 * S, oy + 534 * S
    return (cx - w / 2, cy - h, cx + w / 2, cy)


def check(slots, intend):
    rows = []
    for tag, a0 in ARENAS.items():
        a = dict(a0); a["S"] = a["cw"] / 900.0
        cb = castle_box(a)
        err, warn = [], []
        nb = a["night"]; night_box = (nb[0], nb[1], nb[0] + nb[2], nb[1] + nb[3])
        st = a["strip"]
        strip_box = (st[0], st[1], st[0] + st[2], st[1] + st[3]) if st else None
        pads = [box(x, y, "pad", a) for x, y, k in slots]
        sps = [box(x, y, intend.get(k, "tower"), a) for x, y, k in slots]
        for i in range(len(pads)):
            for j in range(i + 1, len(pads)):
                o = overlap(pads[i], pads[j], 0.5)
                if o: err.append(("pad-pad", slots[i][:2], slots[j][:2], round(o[0]), round(o[1])))
                o = overlap(sps[i], sps[j], 2.0)
                if o: err.append(("sp-pair", slots[i][:2], slots[j][:2], round(o[0]), round(o[1])))
        for i, s in enumerate(slots):
            o = overlap(sps[i], cb, 2.0)
            if o: err.append(("sp-castle", s[:2], "", round(o[0]), round(o[1])))
            o = overlap(sps[i], night_box, 2.0)
            if o: err.append(("sp-night", s[:2], s[2], round(o[0]), round(o[1])))
            if strip_box:
                o = overlap(sps[i], strip_box, 2.0)
                if o: err.append(("sp-strip", s[:2], s[2], round(o[0]), round(o[1])))
            b = sps[i]
            if b[0] < -2 or b[2] > a["cw"] + 2 or b[1] < -60 or b[3] > a["ch"] + 2:
                err.append(("offscreen", s[:2], s[2], round(b[0]), round(b[1])))
            if overlap(pads[i], night_box, 0.5):
                warn.append(("pad-night", s[:2]))
        rows.append((tag, err, warn))
    return rows


def report(name, slots, intend):
    rows = check(slots, intend)
    nerr = sum(len(e) for _, e, _ in rows)
    nwarn = sum(len(w) for _, _, w in rows)
    print(f"== {name}  슬롯 {len(slots)}  error {nerr}  warn {nwarn}")
    kinds = {}
    for x, y, k in slots: kinds[k] = kinds.get(k, 0) + 1
    print("   ", kinds)
    for tag, err, warn in rows:
        for e in err: print("    E", tag, e)
        for w in warn: print("    w", tag, w)
    return nerr


if __name__ == "__main__":
    cand = json.load(open(sys.argv[1]))
    intend = {"choke": "wall", "high": "tower", "fertile": "mill"}
    total = 0
    for name, slots in cand.items():
        total += report(name, [(x, y, k) for x, y, k in slots], intend)
    print("TOTAL ERROR", total)
