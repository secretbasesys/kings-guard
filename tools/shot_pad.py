import os
os.environ.setdefault("LD_LIBRARY_PATH","/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/workspace/.cache/chrome/chrome-linux64/chrome",args=["--no-sandbox","--allow-file-access-from-files"])
    pg=b.new_page(viewport={"width":1300,"height":760}, device_scale_factor=2)
    pg.goto("file:///workspace/work/kings-guard/tools/padpreview.html"); pg.wait_for_timeout(400)
    pg.screenshot(path="/workspace/work/kings-guard/shots/pad_preview_v2.png")
    b.close()
