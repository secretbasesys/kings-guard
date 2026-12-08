import os, json, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    ctx=b.new_context(viewport={"width":390,"height":844}, has_touch=True)
    pg=ctx.new_page()
    pg.on("console", lambda m: errs.append(("console",m.type,m.text)) if m.type in ("error","warning") else None)
    pg.on("pageerror", lambda e: errs.append(("pageerror",str(e))))
    pg.goto(URL); pg.wait_for_timeout(900)
    print("version", pg.evaluate("KG.version()"))
    for bf in ["plains","bridges","fortress","frost"]:
        st=pg.evaluate("(bf)=>{const s=KG.debug.newRun(bf,'sword');return {bf:s.bf,n:s.slots.length,castle:s.castle,slots:s.slots.map(x=>x.id+':'+x.kind)}}",bf)
        print(st["bf"], st["n"], st["castle"], st["slots"][:3])
    # 성채 업그레이드 + 건설 7종
    r=pg.evaluate("""()=>{
      const out=[];
      KG.debug.newRun('plains','sword'); KG.debug.gold(3000);
      out.push(['castle1',KG.state().castleLv]);
      out.push(['up1',KG.debug.castle? KG.debug.castle(): 'n/a']);
      return out;
    }""")
    print(r)
    print("errors", errs[:12])
    ctx.close(); b.close()
