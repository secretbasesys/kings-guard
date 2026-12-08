import os, json, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
sys.path.insert(0,'/workspace/work/kings-guard')
from playwright.sync_api import sync_playwright
import balance as B
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=B.CHROME,args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto(B.URL); pg.wait_for_timeout(500)
    for mode in ["none","full"]:
        pg.evaluate("G.meta.legacy=%s; G.meta.fame=9999; G.saveMeta()"%json.dumps(B.LEG[mode]))
        for i in range(3):
            res=B.play_campaign(pg,"frost",max_nights=8,log=lambda *a: None)
            print(mode,i,"nights",len(res),"result",res[-1]["screen"] if res else None,
                  "castle",res[-1]["castle"] if res else None,"lv",res[-1]["lv"] if res else None)
    b.close()
