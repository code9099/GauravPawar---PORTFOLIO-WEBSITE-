from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(__file__).resolve().parent.parent/'app/web/public'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 for w,h,postfix in [(1900,900,''),(430,932,'-mobile')]:
  p=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=1 if w>500 else 2)
  for name,args in [('portrait',''),('contact','&call=1#contact')]:
   p.goto('http://127.0.0.1:5192/?pose=3.24'+args)
   p.wait_for_selector('canvas[data-call="hold"]' if args else 'canvas[data-ready]',timeout=45000)
   p.wait_for_timeout(1200)
   p.add_style_tag(content="main,footer,.grain,.chapters,.scrim,.fog{visibility:hidden!important}")
   p.wait_for_timeout(220)
   p.screenshot(path=root/(name+postfix+'.jpg'),type='jpeg',quality=93)
   print(name,postfix)
  p.context.close()
 p=b.new_page(viewport=dict(width=1200,height=630))
 p.goto('http://127.0.0.1:5192/?pose=3.24')
 p.wait_for_selector('canvas[data-ready]')
 p.wait_for_timeout(1200)
 p.screenshot(path=root/'cover.jpg',type='jpeg',quality=93)
 b.close()
