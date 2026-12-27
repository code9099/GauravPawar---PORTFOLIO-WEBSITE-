import sys,time,json
from PIL import Image
exec(Path('ROOM_REVIEW/PHASE_3/regression.py').read_text(encoding='utf-8-sig').split('with sync_playwright')[0]) if False else None
from pathlib import Path
exec(Path('ROOM_REVIEW/PHASE_3/regression.py').read_text(encoding='utf-8-sig').split('with sync_playwright')[0])
out=Path('ROOM_REVIEW/PHASE_4')/sys.argv[1]
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for room in ['cafe','library']:
  for width in [1280,390]:
   tag=room+str(width)
   p=b.new_page(viewport=dict(width=width,height=800 if width>400 else 844),has_touch=width<400,record_video_dir=str(out) if sys.argv[1]!='before' else None)
   p.on('pageerror',lambda e:print('error',e))
   p.set_default_timeout(18000)
   p.goto(f'http://127.0.0.1:{s.server_port}/{room}/')
   c=p.locator('.place canvas[data-ready]') if sys.argv[1]!='before' else p.locator('.place canvas');c.wait_for()
   print(tag,p.evaluate('performance.now()'),flush=True)
   p.wait_for_timeout(3000)
   print(p.evaluate("performance.getEntriesByType('resource').map(e=>[e.name.split('/').pop(),Math.round(e.duration),Math.round(e.responseEnd)])"),flush=True)
   def snap(n):
    p.screenshot(path=str(out/(tag+n+'.jpg')),type='jpeg',quality=92)
   snap('seat')
   if sys.argv[1]!='before':
    print('marks',p.evaluate("performance.getEntriesByType('mark').map(e=>[e.name,Math.round(e.startTime)])"),flush=True)
    print('raf',p.evaluate('''()=>new Promise(done=>{let a=[],start=performance.now(),last=start;function f(t){a.push(t-last);last=t;if(t-start<5000)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);done([a.length,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)]])}}requestAnimationFrame(f)})'''),flush=True)
    p.get_by_text('Room tone' if room=='library' else 'Rain sound',exact=True).click()
    p.wait_for_timeout(1200)
    p.get_by_text('Mute',exact=True).click()

   if width>400:
    for mode in ['auto','max']:
     if mode=='max':
      p.get_by_text('Reset view').click()
      p.locator('.place select').select_option('3');p.wait_for_timeout(900)
     for i,x in enumerate([0,180,305,305,305,305,305,305]):
      if x:
       p.mouse.move(810,370);p.mouse.down();p.mouse.move(810-x,370,steps=5);p.mouse.up()
      p.wait_for_timeout(330);snap(mode+str(i))
    p.get_by_text('Reset view').click()
   if sys.argv[1]!='before':
    for key in (['Conversation','Receipt'] if room=='cafe' else ['Books','Writing desk']):
     p.locator('.place-menu').get_by_text(key,exact=True).click()
     p.wait_for_timeout(1200)
     if key=='Conversation':
      for q in ['Tell me about Zariya','What did you contribute to it?','How can I contact him?']:
       p.get_by_label('Ask Gaurav').fill(q);p.get_by_label('Ask Gaurav').press('Enter');p.wait_for_timeout(950);print(p.locator('[role=status]').inner_text(),flush=True)
     snap(key);p.keyboard.press('Escape');p.wait_for_timeout(800)
    if width>400:
     p.keyboard.down('s');p.wait_for_timeout(900);p.keyboard.up('s')
    else:p.get_by_label('Step back').tap()
    p.locator('canvas[data-walking]').wait_for();p.wait_for_timeout(900);snap('walk')
    print('calls',c.get_attribute('data-calls'),flush=True)
   p.close()
   if p.video:p.video.save_as(str(out/(tag+'.webm')));p.video.delete()
