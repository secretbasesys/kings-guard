import os, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
CHROME="/workspace/.cache/chrome/chrome-linux64/chrome"
URL="file:///workspace/downloads/kings-guard.html#qa"
W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv)>2 else (390,844)
tag = sys.argv[3] if len(sys.argv)>3 else "m"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    ctx=b.new_context(viewport={"width":W,"height":H}, has_touch=True, device_scale_factor=2)
    pg=ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(800)
    for bf in ["plains","bridges","fortress","frost"]:
        pg.evaluate("(bf)=>{KG.debug.newRun(bf,'sword');KG.debug.gold(400);}", bf)
        pg.wait_for_timeout(350)
        pg.screenshot(path=f"shots/v15_{tag}_{bf}_day.png")
    # 건설 시트
    pg.evaluate("()=>{KG.debug.newRun('plains','sword');KG.debug.gold(400);}")
    pg.wait_for_timeout(200)
    pg.evaluate("""()=>{const s=KG.S.slots[3]; const r=document.getElementById('game').getBoundingClientRect();
      const v=R.view(); const x=v.ox+s.x*v.S+r.left, y=v.oy+s.y*v.S+r.top;
      const ev=new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:1,pointerType:'touch',bubbles:true});
      document.getElementById('game').dispatchEvent(ev);
      const up=new PointerEvent('pointerup',{clientX:x,clientY:y,pointerId:1,pointerType:'touch',bubbles:true});
      document.getElementById('game').dispatchEvent(up);}""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"shots/v15_{tag}_buildsheet.png")
    # 성채 시트
    pg.evaluate("()=>{document.getElementById('shade').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}")
    pg.wait_for_timeout(200)
    pg.evaluate("""()=>{const r=document.getElementById('game').getBoundingClientRect();
      const v=R.view(); const x=v.ox+D.CASTLE.x*v.S+r.left, y=v.oy+(D.CASTLE.y-20)*v.S+r.top;
      const d=document.getElementById('game');
      d.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:2,pointerType:'touch',bubbles:true}));
      d.dispatchEvent(new PointerEvent('pointerup',{clientX:x,clientY:y,pointerId:2,pointerType:'touch',bubbles:true}));}""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"shots/v15_{tag}_castlesheet.png")
    ctx.close(); b.close()
print("shots done")
