from pathlib import Path
exec(Path('ROOM_REVIEW/PHASE_3/regression.py').read_text(encoding='utf-8-sig').split('with sync_playwright')[0])
out=Path('WORKSHOP_REVIEW/PHASE_5')
base=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for w in (1280,390):
  tag=str(w)
  p=b.new_page(viewport=dict(width=w,height=800 if w>400 else 844),has_touch=w<400,record_video_dir=str(out),reduced_motion='reduce' if w<400 else 'no-preference')
  p.set_default_timeout(12000)
  p.on('pageerror',lambda e:print('ERROR',e))
  external=[]
  p.on('request',lambda r:external.append(r.url.split('/')[2]) if r.url.startswith('http') and not r.url.startswith(base) else None)
  p.add_init_script('''new MutationObserver(()=>{if(document.querySelector('.labHead button')&&!window.reviewTime)window.reviewTime=performance.now()}).observe(document,{subtree:true,childList:true})''')
  p.goto(base+'work/')
  def click(t):p.get_by_text(t,exact=True).first.click()
  def shot(n):
   p.wait_for_timeout(550)
   p.screenshot(path=out/(tag+n+'.jpg'),type='jpeg',quality=90)
  p.locator('.lab h1').wait_for()
  print(w,'headline',p.evaluate('performance.now()'),flush=True)
  p.locator('canvas[data-ready]').wait_for()
  print('ready',p.evaluate('performance.now()'),p.evaluate("performance.getEntriesByType('paint').map(e=>[e.name,e.startTime])"),flush=True)
  p.wait_for_timeout(1500);shot('entrance')
  print('review control ms',p.evaluate('window.reviewTime'),flush=True)
  if w>400:
   p.mouse.click(510,395);p.locator('dialog[open]').wait_for();click('Expand');shot('expanded');click('Compact');p.keyboard.press('Escape');p.locator('dialog[open]').wait_for(state='hidden')
  click('Quick technical review ↗');shot('review')
  print('links',p.locator('dialog[open] a').evaluate_all("els=>els.map(e=>e.href.split(':')[0]=='data'?'download':e.href)"))
  with p.expect_download() as d:click('Résumé ↓ TXT')
  assert 'Gaurav' in d.value.path().read_text(encoding='utf8')
  p.keyboard.press('Escape');p.locator('dialog[open]').wait_for(state='hidden')
  click('Explore the Workshop →')
  for tier in ['0','2','3','-1']:p.get_by_label('Quality').select_option(tier)
  if w<400:p.get_by_label('Step back').tap()
  else:p.keyboard.down('s');p.wait_for_timeout(350);p.keyboard.up('s')
  shot('walk')
  for i,name in enumerate(['AnytimeLLM','Zariya','JanConnect','Applied AI']):
   click('0'+str(i+1)+' '+name)
   p.locator('dialog[open]').wait_for()
   shot(name)
   for test in range([4,2,2,3][i]):
    p.get_by_label('Test case').select_option(str(test))
    if i==0 and test==0:p.get_by_label('Business').select_option('1')
    click('Step →');click('← Back')
    p.locator('.paths button').last.click()
    print(i,test,p.locator('.payload strong').all_inner_texts(),flush=True)
    if i==0 and test==0:
     assert p.locator('.payload strong').count()==2
     click('Swap businesses ⇄');shot('comparison')
   if i==0:
    click('Replay');p.wait_for_timeout(1700);click('Pause')
   click('Notebook');shot(name+'Notes')
   click('Product');shot(name+'Product')
   p.go_back();p.locator('dialog[open]').wait_for(state='hidden')
  print('external',external,flush=True)
  click('Reset view');click('Guided visit');click('Next bench →');p.keyboard.press('Escape')
  p.locator('dialog[open]').wait_for(state='hidden')
  p.goto(base+'work/#work/anytimellm')
  p.locator('#work-title').wait_for();p.keyboard.press('Escape')
  for slug in ['zariya','janconnect']:
   p.goto(base+'work/#work/'+slug);p.locator('#work-title').wait_for();print('case',p.locator('#work-title').inner_text());p.keyboard.press('Escape')
  p.close();p.video.save_as(str(out/(tag+'.webm')));p.video.delete()
 p=b.new_page()
 p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
 p.goto(base+'work/');p.get_by_text('Quick technical review ↗').click();p.locator('dialog[open]').wait_for()
 p.get_by_text('Text edition',exact=False).wait_for(state='attached')
 print('fallback',p.locator('[role=status]').text_content())
 p.close()
 for route in ['','achievements/','library/','cafe/','work/','work/']:
  p=b.new_page();p.goto(base+route);p.locator('main').first.wait_for()
  print(p.title(),flush=True);p.close()
