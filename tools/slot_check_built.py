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
  const cb={x:cX-cs.w/2,y:cY-cs.h,w:cs.w,h:cs.h};
  const night=document.getElementById('btnNight').getBoundingClientRect();
  const g=document.getElementById('game').getBoundingClientRect();
  const nb={x:night.x-g.x,y:night.y-g.y,w:night.width,h:night.height};
  const dock=document.getElementById('dock').getBoundingClientRect();
  const db={x:dock.x-g.x,y:dock.y-g.y,w:dock.width,h:dock.height};
  const hud=document.getElementById('hud').getBoundingClientRect();
  const hb={x:hud.x-g.x,y:hud.y-g.y,w:hud.width,h:hud.height};
  const strip=document.getElementById('topstrip');
  const sb=(strip && getComputedStyle(strip).display!=='none') ? (()=>{const r=strip.getBoundingClientRect();return {x:r.x-g.x,y:r.y-g.y,w:r.width,h:r.height}})() : null;
  const box=(s,kind)=>{
    const cx=v.ox+s.x*v.S, cy=v.oy+s.y*v.S;
    if(kind==='pad') { const w=32*px,h=15*px; return {x:cx-w/2,y:cy-h/2,w:w,h:h}; }
    const nm=SPR[kind]||kind;
    const sz=SP.size(nm,px)||{w:40,h:40}; return {x:cx-sz.w/2,y:cy-sz.h,w:sz.w,h:sz.h};
  };
  const hit=(a,b)=> (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x) > 2) && (Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y) > 2);
  const SPR={wall:'wall1',tower:'tower1',arcane:'arcane1',mortar:'mortar1',barracks:'barracks1',mill:'mill1',forge:'forge1'};
  const intend={choke:'wall',high:'tower',fertile:'mill'};
  const allTypes=Object.keys(D.BUILD);
  const pads=G.S.slots.map(s=>box(s,'pad'));
  const sps=G.S.slots.map(s=>box(s,intend[s.kind]));
  const bad=[];
  for(let i=0;i<pads.length;i++){
    for(let j=i+1;j<pads.length;j++){ if(hit(pads[i],pads[j])) bad.push(['pad',i,j]); }
    for(let j=i+1;j<sps.length;j++){ if(hit(sps[i],sps[j])) bad.push(['sp',i,j]); }
    if(hit(sps[i],cb)) bad.push(['castle',i]);
    if(hit(pads[i],cb)) bad.push(['pad-castle',i]);
    if(hit(sps[i],nb)) bad.push(['night',i]);
    if(hit(pads[i],nb)) bad.push(['pad-night',i]);
    if(hit(sps[i],db)) bad.push(['dock',i]);
    if(hit(sps[i],hb)) bad.push(['hud',i]);
    if(hit(pads[i],hb)) bad.push(['pad-hud',i]);
    if(sb && hit(sps[i],sb)) bad.push(['strip',i]);
    if(sb && hit(pads[i],sb)) bad.push(['pad-strip',i]);
    const b=sps[i], p=pads[i], W=v.w, H=v.h;
    if(b.x<-2||b.x+b.w>W+2||b.y<-60||b.y+b.h>H+2) bad.push(['offscreen',i,Math.round(b.x),Math.round(b.y)]);
    if(p.x<-2||p.x+p.w>W+2||p.y<-2||p.y+p.h>H+2) bad.push(['pad-offscreen',i,Math.round(p.x),Math.round(p.y)]);
    /* 모든 건물 스프라이트가 성채/이웃과 겹치지 않는지 */
    allTypes.forEach(t=>{ if(hit(box(G.S.slots[i],t),cb)) bad.push(['castle-'+t,i]); });
    allTypes.forEach(t=>{ for(let j=i+1;j<sps.length;j++){ if(hit(box(G.S.slots[i],t), box(G.S.slots[j], intend[G.S.slots[j].kind]))) bad.push(['bx-'+t,i,j]); } });
  }
  const hot=bad.filter(b=>['pad','pad-castle','castle','night','pad-night','dock','hud','pad-hud','strip','pad-strip','offscreen','pad-offscreen'].indexOf(b[0])>=0 || String(b[0]).indexOf('castle-')===0);
  const spr=bad.filter(b=>hot.indexOf(b)<0);
  let maxOv=0; spr.forEach(b=>{ const i=b[1], j=b[2]; if(typeof j!=='number') return;
    const A=sps[i], B=sps[j];
    const ox=Math.min(A.x+A.w,B.x+B.w)-Math.max(A.x,B.x), oy=Math.min(A.y+A.h,B.y+B.h)-Math.max(A.y,B.y);
    if(ox>0&&oy>0) maxOv=Math.max(maxOv, Math.min(ox,oy)); });
  return {bf:bf, n:G.S.slots.length, view:v, bad:hot, spr:spr.length, maxSprOv:+maxOv.toFixed(1), S:+v.S.toFixed(3), px:px, castle:D.CASTLE};
}"""
out={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    for w,h,tag in [(320,568,"320x568"),(360,640,"360x640"),(390,844,"390x844"),(1280,800,"1280x800"),(844,390,"844x390")]:
        ctx=b.new_context(viewport={"width":w,"height":h}, has_touch=(w<900))
        pg=ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(700)
        rows=[]
        for bf in ["plains","bridges","fortress","frost"]:
            r=pg.evaluate(JS, bf); rows.append(r)
            print(tag, bf, "n=%d"%r["n"], "BAD" if r["bad"] else "ok", "sprOv=%d(max %.1fpx)"%(r["spr"],r["maxSprOv"]), r["bad"][:3])
        out[tag]=rows
        ctx.close()
    b.close()
open("/workspace/work/kings-guard/slot_built_report.json","w").write(json.dumps(out,ensure_ascii=False,indent=1))
print("saved")
