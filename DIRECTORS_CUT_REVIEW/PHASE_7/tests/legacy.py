"""Run an earlier phase's review script unchanged against this build.
Output goes to PHASE_7/regression so earlier evidence is never overwritten, and controls that
moved into Experience Settings are driven there. usage: legacy.py SCRIPT [args], from the repo root."""
import re,sys,os
from pathlib import Path
from playwright.sync_api import BrowserType
script=Path(sys.argv[1]);out=Path(os.environ.get('LEGACY_OUTPUT','DIRECTORS_CUT_REVIEW/PHASE_7/regression'))/re.sub(r'\W+','-',str(script.with_suffix(''))).lower();out.mkdir(parents=True,exist_ok=True)
(out/'after').mkdir(exist_ok=True)
import http.server;http.server.ThreadingHTTPServer.request_queue_size=128;http.server.ThreadingHTTPServer.handle_error=lambda *a:None
launch=BrowserType.launch
def gpu(self,**k):k['args']=[*k.get('args',[]),'--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio'];return launch(self,**k)
BrowserType.launch=gpu
TIERS={'-1':'Automatic','0':'Light','1':'Balanced','2':'High','3':'Ultra'}
def tier(p,t):
    p.locator('.settings-button:visible').first.click();p.locator('dialog.settings label').filter(has_text=TIERS[t]).click();p.keyboard.press('Escape');p.locator('dialog.settings').wait_for(state='detached')
class Toggle:
    """The old Motion button, expressed through Settings."""
    def __init__(s,p):s.p=p
    def inner_text(s):return s.p.evaluate("document.documentElement.dataset.motion")
    def get_attribute(s,_):return 'true' if s.inner_text()=='full' else 'false'
    def click(s):
        want='Reduced' if s.inner_text()=='full' else 'Full';s.p.locator('.settings-button:visible').first.click();s.p.locator('dialog.settings label').filter(has_text=want).first.click();s.p.keyboard.press('Escape')
src=script.read_text(encoding='utf-8-sig')
src=re.sub(r"^out=Path\((__file__\)\.parent|'[^']+'\))",lambda _:f"out=Path({out.as_posix()!r})",src,flags=re.M)
src=src.replace("p.locator('.place select').select_option(tier)","tier_(p,tier)").replace("p.locator('.place select').select_option('3')","tier_(p,'3')").replace("p.get_by_label('Quality').select_option(tier)","tier_(p,tier)").replace("p.locator('.hero .motion')","Toggle(p)")
src=src.replace("Path('CHARACTER_REVIEW/PHASE_6')/sys.argv[1]","out") if 'argv[1]' not in src else src
src=src.replace("p.locator('select').select_option(str(i))","(p.keyboard.press('Escape'),tier_(p,str(i)))")
src=src.replace("   click('Guided tour');p.locator('.caption').wait_for();shot('guided')","   p.get_by_role('button',name='Controls',exact=True).click();click('Guided tour');p.locator('.caption').wait_for();shot('guided')")
# Since Phase 4 the café table hides the floor from the seat on phones; floor.py covers floor taps there.
src=src.replace("else:p.touchscreen.tap(196,670 if room=='library' else 561)","elif room=='library':p.touchscreen.tap(196,670)\n   else:p.get_by_label('Step back').tap()")
src=src.replace("else:p.touchscreen.tap(190,660)","elif r=='library':p.touchscreen.tap(190,660)\n   else:p.get_by_label('Step back').tap()")
src=src.replace("p.locator('input')","p.get_by_label('Ask Gaurav')") # Phase 4 added a second input.
# Some legacy scripts allocate a random loopback port. Route their browser
# navigation through the requested deployment, including those dynamic ports.
from urllib.parse import urlsplit
from playwright.sync_api import Page
base=os.environ.get('BASE','http://127.0.0.1:4181/').rstrip('/')+'/'
goto=Page.goto
def visit(page,url,**kwargs):
    parts=urlsplit(url)
    if parts.hostname == '127.0.0.1':
        url=base+parts._replace(scheme='',netloc='').geturl().lstrip('/')
    print('Visiting',url,flush=True)
    return goto(page,url,**kwargs)
Page.goto=visit
# ONLY="old=>new;;old=>new" narrows a long script to one room or size so parts can run side by side.
for pair in filter(None,os.environ.get('ONLY','').split(';;')):
    old,new=pair.split('=>');assert old in src,old;src=src.replace(old,new)
if script.name=='devices.py':
    src=src.replace('''p.wait_for_function("document.querySelector('.arrival small').textContent===''")''', '''p.locator('.arrival small:empty').wait_for(state='attached')''')
sys.argv=[str(script),*sys.argv[2:]]
exec(compile(src,str(script),'exec'),{'__name__':'__main__','__file__':str(script),'tier_':tier,'Toggle':Toggle})
