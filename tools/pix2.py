import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto(URL); pg.wait_for_timeout(400)
    pg.evaluate("G.newRun('frost','sword'); UI.onState()")
    pg.wait_for_timeout(900)
    print(pg.evaluate("G.S.bf"))
    print(pg.evaluate("""(()=>{const c=document.getElementById('game');const g=c.getContext('2d');
      const out=[];[[30,650],[200,650],[330,120],[100,420],[195,200],[195,300]].forEach(([x,y])=>{
        const a=g.getImageData(x,y,1,1).data; out.push([x,y,a[0],a[1],a[2]])});return out})()"""))
    b.close()
