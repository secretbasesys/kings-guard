import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
URL="file:///workspace/downloads/kings-guard.html#qa"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto(URL); pg.wait_for_timeout(500)
    pg.evaluate("KG.debug.jump('frost',3); UI.onState()")
    pg.wait_for_timeout(600)
    print(pg.evaluate("""(()=>{const c=document.getElementById('game');const g=c.getContext('2d');
      const d=Math.min(3,devicePixelRatio||1);
      const px=(x,y)=>{const a=g.getImageData(Math.round(x*d),Math.round(y*d),1,1).data;return [a[0],a[1],a[2]]};
      return {field:px(60,300), field2:px(320,520), road:px(c.clientWidth/2,200), edge:px(10,300), castle:px(c.clientWidth/2,c.clientHeight/2)}})()"""))
    pg.screenshot(path="shots/v13_frost_crop.png", clip={"x":0,"y":180,"width":390,"height":300})
    b.close()
