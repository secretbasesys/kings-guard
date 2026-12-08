import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(400)
    pg.evaluate("G.newRun('frost','sword'); UI.onState()"); pg.wait_for_timeout(800)
    print(pg.evaluate("""(()=>{const gr=R._ground(); const g=gr.getContext('2d');
      const d=Math.min(3,devicePixelRatio||1);
      const px=(x,y)=>{const a=g.getImageData(Math.round(x*d),Math.round(y*d),1,1).data;return [a[0],a[1],a[2]]};
      return {size:[gr.width,gr.height], bf:G.S.bf, s1:px(60,300), s2:px(200,180), s3:px(300,420)}})()"""))
    # save ground as image
    data=pg.evaluate("R._ground().toDataURL('image/png')")
    import base64
    open('/workspace/work/kings-guard/shots/ground_frost.png','wb').write(base64.b64decode(data.split(',')[1]))
    b.close()
