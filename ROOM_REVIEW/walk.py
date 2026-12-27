from playwright.sync_api import sync_playwright
from PIL import Image
from pathlib import Path
out=Path('ROOM_REVIEW')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for room in ['cafe','library']:
  for w,h in [(1280,800),(390,844)]:
   p=b.new_page(record_video_dir=str(out),viewport=dict(width=w,height=h),has_touch=w<500)
   p.set_default_timeout(14000)
   p.on('pageerror',lambda e:print(e,flush=True))
   p.on('console',lambda m:print(m.text[:160]) if m.type=='error' else None)
   res=[]
   p.on('response',lambda r:res.append(r.status) if 'club.glb' in r.url else None)
   p.goto('http://127.0.0.1:5192/'+room+'/')
   p.locator('.place canvas').wait_for()
   p.wait_for_timeout(4000)
   def shot(n):
    f=str(out/(room+str(w)+n+'.jpg'))
    p.screenshot(path=f,type='jpeg',quality=92)
    a=Image.open(f);a.thumbnail((580,370));a.save(f+'.png')
   shot('seated')
   print(room,w,res,flush=True)
   if w>500:
    p.keyboard.down('s');p.wait_for_timeout(780);p.keyboard.up('s')
    p.mouse.move(1135,403);p.mouse.down();p.mouse.move(425,400,steps=9);p.mouse.up()
   else:p.touchscreen.tap(196,670 if room=='library' else 561)
   p.locator('canvas[data-walking]').wait_for()
   p.wait_for_timeout(600);shot('walk')
   p.get_by_text('Reset view').click()
   p.locator('canvas[data-walking]').wait_for(state='detached')
   p.get_by_text('Lamp on').click()
   p.get_by_text('Guided visit').click()
   p.locator('dialog[open]').wait_for()
   p.go_back()
   p.close()
   p.video.save_as(str(out/(room+str(w)+'-free.webm')))
   p.video.delete()
