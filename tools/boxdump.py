import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
JS="""(bf)=>{
  KG.debug.newRun(bf,'sword');
  const v=R.view(), px=R.px;
  const cs=SP.size('castle',px);
  const cX=v.ox+D.CASTLE.x*v.S, cY=v.oy+(D.CASTLE.y+34)*v.S;
  const cb=[cX-cs.w/2,cY-cs.h,cX+cs.w/2,cY];
  const night=document.getElementById('btnNight').getBoundingClientRect();
  const g=document.getElementById('game').getBoundingClientRect();
  const nb=[night.x-g.x,night.y-g.y,night.x-g.x+night.width,night.y-g.y+night.height];
  const pad=(s)=>{const cx=v.ox+s.x*v.S, cy=v.oy+s.y*v.S; const w=32*px,h=15*px; return [Math.round(cx-w/2),Math.round(cy-h/2),Math.round(cx+w/2),Math.round(cy+h/2)];};
  const spr=(s,t)=>{const cx=v.ox+s.x*v.S, cy=v.oy+s.y*v.S; const sz=SP.size(t,px)||{w:40,h:40}; return [Math.round(cx-sz.w/2),Math.round(cy-sz.h),Math.round(cx+sz.w/2),Math.round(cy)];};
  return {bf, S:+v.S.toFixed(3), px, vw:v.w, vh:v.h, castle:cb.map(Math.round), night:nb.map(Math.round),
    slots:G.S.slots.map(s=>({id:s.id,x:s.x,y:s.y,k:s.kind,pad:pad(s),wall:spr(s,'wall'),tower:spr(s,'tower'),castle:spr(s,'castle')}))};
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    for w,h,tag in [(320,568,"320x568"),(1280,800,"1280x800"),(844,390,"844x390")]:
        ctx=b.new_context(viewport={"width":w,"height":h}, has_touch=(w<900))
        pg=ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(600)
        for bf in ["plains","fortress","frost"]:
            r=pg.evaluate(JS,bf)
            print(tag, bf, "S",r["S"],"px",r["px"],"view",r["vw"],r["vh"],"castle",r["castle"],"night",r["night"])
            for s in r["slots"]:
                print("   ",s["id"],s["x"],s["y"],s["k"],"pad",s["pad"],"wall",s["wall"],"tower",s["tower"])
        ctx.close()
    b.close()
