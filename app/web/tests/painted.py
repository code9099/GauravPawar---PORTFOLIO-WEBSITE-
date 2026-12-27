"""Check actual glyph foregrounds against the same frame with ink removed."""
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
import sys,io
def light(rgb):
    c=rgb/255.
    return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4) @ [.2126,.7152,.0722]
def frame(page):
    return np.asarray(Image.open(io.BytesIO(page.screenshot())).convert("RGB"),dtype=float)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome")
    for width,height in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=width,height=height))
        p.goto(sys.argv[1])
        p.wait_for_selector("canvas[data-ready]")
        p.wait_for_timeout(1500)
        if width==1280:
            p.locator("#works").evaluate("e=>e.scrollIntoView({behavior:'instant'})")
            p.wait_for_timeout(3200)
        sel="#name em" if width==390 else ".index small,.index em,.index strong,.index .label,.index .advance,.progress button"
        ink=frame(p)
        p.screenshot(path=f"test-results/ink-{width}.png")
        p.add_style_tag(content=sel+'{-webkit-text-fill-color:transparent!important}')
        bg=frame(p)
        for e in p.locator(sel).all():
            r=e.bounding_box()
            if not r: continue
            x,y,w,h=map(round,r.values())
            if x<0 or y<0: continue
            area=np.s_[y:y+h,x:x+w]
            rgb=np.array(e.evaluate("e=>getComputedStyle(e).color.match(/[0-9]+/g).slice(0,3).map(Number)"))
            pixels=(abs(ink[area]-rgb).max(2)<14)&(abs(ink[area]-bg[area]).max(2)>30)
            if not pixels.any(): continue
            a=light(rgb)+.05
            q=light(bg[area][pixels])+.05
            ratios=np.maximum(a/q,q/a)
            print(width,e.inner_text()[:28],len(q),round(np.percentile(ratios,1),2),round(np.median(ratios),2))
        p.close()
