from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
class Silent(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Silent,directory='app/web/dist'))
Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for room in ['cafe','library','cafe','library','','work','achievements']:
  p=b.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce')
  p.set_default_timeout(18000)
  p.on('pageerror',lambda e:print(e))
  if room in ['cafe','library'] and globals().get(room):p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
  p.goto('http://127.0.0.1:'+str(s.server_port)+'/'+room+('/' if room else ''))
  if room in ['cafe','library']:
   if globals().get(room):p.get_by_text('Text edition').wait_for()
   else:
    p.locator('.place canvas').wait_for()
    print(room,'canvas ms',p.evaluate('performance.now()'),flush=True)
   globals()[room]=True
   p.get_by_text('Guided visit').click()
   p.locator('dialog[open]').wait_for()
   if room=='cafe':
    p.locator('input').fill('Tell me about AnytimeLLM')
    p.locator('input').press('Enter')
    p.get_by_text('Open laptop →').click()
    p.locator('dialog[aria-label=Laptop]').wait_for()
    assert p.locator('dialog a').count()>=3
   p.keyboard.press('Escape')
   p.locator('dialog[open]').wait_for(state='hidden')
  else:p.locator('main').first.wait_for()
  print(p.title(),flush=True)
  p.close()
