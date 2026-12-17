from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
a=Path(__file__).parent/'screenshots'
base=os.getenv('REVIEW_URL','http://127.0.0.1:5192/')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 for line in sys.argv[1:]:
  dims,*views=line.split(',')
  w,h=map(int,dims.split('x'))
  p=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=1,reduced_motion='reduce' if 'still' in views else 'no-preference')
  p.on('console',lambda m:print(m.text[:400]) if m.type=='error' else None)
  p.on('pageerror',lambda e: print(str(e)[:300]))
  p.goto(base+('?pose=3.24' if 'fixed' in views else ''))
  if 'still' not in views: p.wait_for_selector('canvas[data-ready]',timeout=45000)
  p.wait_for_timeout(1600)
  for v in views:
   if v in ['fixed','still']:continue
   if v=='print': p.locator('.print').click();p.wait_for_selector('.proof img',timeout=12000)
   elif v=='layer': p.locator('.reveal').first.click();p.wait_for_timeout(1150)
   elif v=='next': p.locator('.another').click();p.wait_for_timeout(1900)
   elif v=='case': p.locator('.index button').first.click()
   elif v=='diagram': p.locator('.architecture').evaluate("el=>el.scrollIntoView({behavior:'instant'})")
   elif v.startswith('panel'):
    p.locator('.progress button').nth(int(v[-1])).click();p.wait_for_timeout(1400)
   elif v.startswith('call'):
    p.goto(base+'?pose=3.24&call='+str(int(v[4:])/100)+'#contact')
    p.wait_for_selector('canvas[data-call]')
   elif v not in ['home','poster']:
    if 'call=' in p.url: load=p.goto(base);p.wait_for_selector('canvas[data-ready]')
    p.locator('#'+v).evaluate("el=>el.scrollIntoView({behavior:'instant'})")
    if v=='contact' and 'still' not in views:p.wait_for_selector('canvas[data-call=hold]')
    p.wait_for_timeout(1550)
   p.wait_for_timeout(950)
   p.screenshot(path=a/(v+'-'+str(w)+'.png'))
   print(v,w,p.evaluate("document.documentElement.scrollWidth"))
  p.context.close()
 b.close()
