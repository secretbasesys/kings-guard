import os, json
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
JS="""(bf)=>{
  KG.debug.newRun(bf,'sword');
  const v=R.view(), px=R.px;
  const cs=SP.size('castle',px); const cX=v.ox+500*v.S, cY=v.oy+534*v.S;
  const cb={x:cX-cs.w/2,y:cY-cs.h,w:cs.w,h:cs.h};
  const night=document.getElementById('btnNight').getBoundingClientRect();
  const g=document.getElementById('game').getBoundingClientRect();
  const nb={x:night.x-g.x,y:night.y-g.y,w:night.width,h:night.height};
  const box=(s,kind)=>{
    const cx=v.ox+s.x*v.S, cy=v.oy+s.y*v.S;
    if(kind==='pad') { const w=32*px,h=15*px; return {x:cx-w/2,y:cy-h/2,w:w,h:h}; }
    const sz=SP.size(kind,px)||{w:40,h:40}; return {x:cx-sz.w/2,y:cy-sz.h,w:sz.w,h:sz.h};
  };
  const hit=(a,b)=> (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x) > 2) && (Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y) > 2);
  const intend={choke:'wall',high:'tower',fertile:'mill'};
  const pads=G.S.slots.map(s=>box(s,'pad'));
  const sps=G.S.slots.map(s=>box(s,intend[s.kind]));
  const bad=[];
  for(let i=0;i<pads.length;i++){
    for(let j=i+1;j<pads.length;j++){ if(hit(pads[i],pads[j])) bad.push(['pad',i,j]); if(hit(sps[i],sps[j])) bad.push(['sp',i,j]); }
    if(hit(sps[i],cb)) bad.push(['castle',i]);
    if(hit(sps[i],nb)) bad.push(['night',i]);
    const b=sps[i], W=v.w, H=v.h;
    if(b.x<-2||b.x+b.w>W+2||b.y<-60||b.y+b.h>H+2) bad.push(['offscreen',i,Math.round(b.x),Math.round(b.y)]);
  }
  return {bf:bf, n:G.S.slots.length, kinds:G.S.slots.reduce((m,s)=>{m[s.kind]=(m[s.kind]||0)+1;return m;},{}), bad:bad, S:+v.S.toFixed(3), px:px};
}"""
out={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    for w,h,tag in [(320,568,"320x568"),(360,640,"360x640"),(390,844,"390x844"),(1280,800,"1280x800"),(844,390,"844x390")]:
        ctx=b.new_context(viewport={"width":w,"height":h}, has_touch=(w<900))
        pg=ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(600)
        rows=[]
        for bf in ["plains","bridges","fortress","frost"]:
            r=pg.evaluate(JS, bf); rows.append(r)
            print(tag, bf, "n=%d"%r["n"], r["kinds"], "BAD" if r["bad"] else "ok", r["bad"][:3])
        out[tag]=rows
        ctx.close()
    b.close()
open("/workspace/work/kings-guard/slot_built_report.json","w").write(json.dumps(out,ensure_ascii=False,indent=1))
