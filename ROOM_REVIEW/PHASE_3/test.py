from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
out=Path('ROOM_REVIEW/PHASE_3')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for r in ['cafe','library']:
  for w,h in [(1280,800),(390,844)]:
   print(r,w,flush=True)
   p=b.new_page(viewport=dict(width=w,height=h),has_touch=w<500,record_video_dir=str(out))
   p.set_default_timeout(14000)
   p.on('pageerror',lambda e:print('error',e,flush=True))
   p.goto('http://127.0.0.1:5192/'+r+'/')
   p.locator('.place canvas').wait_for()
   def shot(n):
    path=str(out/(r+str(w)+n+'.jpg'))
    p.screenshot(path=path,type='jpeg',quality=95)
    im=Image.open(path);im.thumbnail((580,360));im.save(path+'.png')
   shot('entry')
   print('canvas ms',p.evaluate('performance.now()'),flush=True)
   p.wait_for_timeout(3200)
   shot('seat')
   print('frame intervals',p.evaluate("""()=>new Promise(resolve=>{let a=[],start=performance.now(),last=start;function f(t){a.push(t-last);last=t;if(t-start<10000)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);resolve([a.length,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)]])}}requestAnimationFrame(f)})"""),flush=True)
   for key in (['Cup','Conversation','Notebook','Laptop','Receipt','Window'] if r=='cafe' else ['Books','Writing desk','Drawer','Window']):
    p.locator('.place-menu').get_by_text(key,exact=True).click()
    p.locator('dialog[open]').wait_for()
    if key=='Conversation':
     for q,expected in [('What was your role in Zariya?','AWS hackathon'),('Tell me about LPL','Lafzon'),('What is your salary','confirmed'),('Tell me about AnytimeLLM','WhatsApp')]:
      p.locator('input').fill(q);p.locator('input').press('Enter')
      assert expected in p.locator('[role=status]').inner_text()
    p.wait_for_timeout(950)
    shot(key)
    p.go_back();p.locator('dialog[open]').wait_for(state='hidden');p.wait_for_timeout(550)
   for tier in ['0','1','2','3','-1']:p.locator('.place select').select_option(tier)
   if w>500:
    p.keyboard.down('s');p.wait_for_timeout(640);p.keyboard.up('s')
   else:p.touchscreen.tap(190,660)
   p.locator('canvas[data-walking]').wait_for()
   p.get_by_text('Reset view').click()
   p.get_by_text('Lamp on').click()
   p.close()
   p.video.save_as(str(out/(r+str(w)+'.webm')));p.video.delete()
