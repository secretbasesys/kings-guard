import os, base64, sys
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
bf=sys.argv[1] if len(sys.argv)>1 else 'plains'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("file:///workspace/downloads/kings-guard.html#qa"); pg.wait_for_timeout(400)
    pg.evaluate("G.newRun('%s','sword'); UI.onState()"%bf); pg.wait_for_timeout(700)
    data=pg.evaluate("R._ground().toDataURL('image/png')")
    open('shots/ground_%s.png'%bf,'wb').write(base64.b64decode(data.split(',')[1]))
    print('saved', bf)
    b.close()
