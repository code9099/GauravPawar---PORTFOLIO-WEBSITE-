from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
class Silent(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Silent,directory='app/web/dist'))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/achievements/'
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
from PIL import Image
out=Path('MEMORY_WALL_REVIEW/PHASE_2')
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 errors=[]
 def page(width,height,record=False):
  p=b.new_page(reduced_motion='reduce',viewport=dict(width=width,height=height),has_touch=width<600,**(dict(record_video_dir=str(out),record_video_size=dict(width=960,height=640)) if record else {}))
  p.set_default_timeout(25000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m: print(m.text[:200],flush=True) if m.type=='error' else None)
  p.goto(url)
  p.locator('.arrival').wait_for()
  p.wait_for_timeout(1600)
  return p
 def shot(name):
  p.wait_for_timeout(350)
  path=out/(name+'.jpg')
  p.screenshot(path=str(path),type="jpeg",quality=94)
  img=Image.open(path);img.thumbnail((700,450));img.save(out/'small.jpg')
  print(name,errors,flush=True)
 def click(t):p.get_by_text(t,exact=True).first.click()
 def drag(dx,dy):
  p.mouse.move(600-dx/2,400-dy/2);p.mouse.down();p.mouse.move(600+dx/2,400+dy/2);p.mouse.up()
 p=page(1200,800,len(sys.argv)==1)
 shot('01-entrance')
 click('Photo collection')
 assert p.locator('figure').count()==15
 p.keyboard.press('Escape')
 print('Renderer',p.evaluate("""()=>{let g=document.querySelector('canvas').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""))
 if len(sys.argv)>1:sys.exit()
 click('Enter the exhibition')
 drag(-301,0);shot('02-left')
 drag(602,0);shot('03-right')
 drag(-301,-248);shot('05-ceiling')
 drag(0,248)
 p.keyboard.down('w')
 print('2s RAF frames',p.evaluate("()=>new Promise(resolve=>{let n=0,t=performance.now();function f(){if(performance.now()-t>2000) resolve(n);else{n++;requestAnimationFrame(f)}} f()})"),flush=True)
 p.keyboard.up('w')
 drag(0,125);shot('06-table')
 p.get_by_label('Controls',exact=True).click();click('Guided tour')
 p.locator('.caption').wait_for();shot('09-guided')
 click('Enlarge');p.locator('dialog img').evaluate('i=>i.decode()');shot('08-inspect')
 p.keyboard.press('Escape');click('Exit tour');shot('07-frame')
 p.keyboard.press('e');p.locator('.caption').wait_for()
 titles=set()
 for i in range(17):
  if i:
   click('Next →');p.locator('.caption').wait_for()
  titles.add(p.locator('.caption h2').inner_text())
  if i==15:shot('cup')
  if i==16:shot('medals')
  if i==7:shot('04-rear')
 assert len(titles)==17,titles
 click('← Prev');p.locator('.caption').wait_for()
 p.go_back();p.locator('.cue').wait_for()
 p.keyboard.press('e');p.locator('.caption').wait_for()
 assert 'Before the keyboard' in p.locator('.caption').inner_text()
 print('17 stops, previous and return passed',flush=True)
 p.close()
 p.video.save_as(str(out/'walkthrough.webm'))
 p=page(1440,900);shot('desktop');p.close()
 p=page(390,844);shot('10-mobile');p.get_by_text('Guided tour',exact=True).first.tap()
 p.locator('.caption').wait_for();shot('mobile-tour');p.get_by_text('Exit tour').tap()
 p.touchscreen.tap(195,400);p.locator('.caption').wait_for()
 p.set_viewport_size(dict(width=844,height=390));shot('final-landscape')
 p.close()
 p=b.new_page()
 p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
 p.goto(url)
 p.get_by_text('3D unavailable.',exact=False).wait_for()
 click('Photo collection')
 assert p.locator('figure').count()==15
 p.keyboard.press('Escape');click('Milestones');p.locator('.pins').wait_for()
 p.close()
 print('Fallback and milestone archive passed')
 assert not errors,errors
