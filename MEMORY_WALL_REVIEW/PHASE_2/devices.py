from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import json
out=Path(__file__).parent
base='http://127.0.0.1:5192/achievements/'
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for mobile in [True,False]:
  p=b.new_page(viewport=dict(width=390 if mobile else 1280,height=844 if mobile else 800),has_touch=mobile,record_video_dir=str(out),record_video_size=dict(width=390 if mobile else 960,height=844 if mobile else 600))
  p.set_default_timeout(12000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(base)
  def click(t):
   btn=p.get_by_text(t,exact=True).first
   btn.tap() if mobile else btn.click()
  def shot(name):
   p.wait_for_timeout(450)
   path=str(out/(name+'.jpg'))
   p.screenshot(path=path,type='jpeg',quality=92)
   im=Image.open(path);im.thumbnail((560,360));im.save(path+'.png')
  p.locator('.arrival').wait_for()
  p.wait_for_function("document.querySelector('.arrival small').textContent===''")
  print('load ms',mobile,p.evaluate('performance.now()'),flush=True)
  shot('portrait' if mobile else 'wide')
  click('Enter the exhibition')
  if mobile:p.touchscreen.tap(195,422)
  else:p.mouse.click(640,400)
  p.locator('.caption').wait_for()
  shot('phone-cup' if mobile else 'trophy')
  if mobile:
   session=p.context.new_cdp_session(p)
   for event,pts in [('touchStart',[150,220]),('touchMove',[65,310]),('touchEnd',[])]:
    session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[dict(x=x,y=350,id=i) for i,x in enumerate(pts)]))
   shot('pinch')
   p.set_viewport_size(dict(width=844,height=390));shot('landscape')
  else:
   p.mouse.move(520,390);p.mouse.down();p.mouse.move(800,380,steps=12);p.mouse.up();p.mouse.wheel(0,-80);shot('turned')
  click('Next →');p.locator('.caption').wait_for();shot('medals-mobile' if mobile else 'medals')
  click('Close');p.wait_for_timeout(2200)
  if not mobile:
   p.get_by_role('button',name='Controls',exact=True).click()
   for i in [0,1,2,3,-1]:
    p.locator('select').select_option(str(i))
    print('quality',i,p.locator('canvas').get_attribute('data-quality'),flush=True)
   click('Guided tour');p.locator('.caption').wait_for();shot('guided')
   p.locator('.details button').click();p.locator('.details button').click()
   click('Exit tour')
   for w,h in [(320,568),(360,800),(375,667),(390,844),(393,852),(412,915),(430,932),(768,1024),(820,1180),(1024,768),(1280,720),(1366,768),(1440,900),(1920,1080),(2560,1440),(3840,2160),(3440,1440)]:
    p.set_viewport_size(dict(width=w,height=h))
    p.wait_for_timeout(250)
    print(w,h,p.evaluate("Array.from(document.querySelectorAll('.exhibit button')).filter(b=>b.offsetWidth&& (b.getBoundingClientRect().right>innerWidth+1||b.getBoundingClientRect().left<0)).map(b=>b.textContent)"),flush=True)
    if w in [320,768,3440]:shot(str(w))
  p.close()
  p.video.save_as(str(out/('mobile.webm' if mobile else 'desktop.webm')))
  p.video.delete()
 print('errors',errors)
