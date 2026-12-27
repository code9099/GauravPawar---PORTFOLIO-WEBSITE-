"""Reduced-motion parity, repeated switching and interruption. Compares pixels of the portrait column."""
import sys,io,json
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
base,out=sys.argv[1],sys.argv[2]
P="localStorage.setItem('curious-prefs','{\"motion\":\"%s\",\"graphics\":1}')"
def shot(g):return Image.open(io.BytesIO(g.screenshot())).convert('RGB')
def disc(im):
    a=np.asarray(im).astype(int);m=(a[:,:,2]>150)&(a[:,:,0]<70)&(a[:,:,1]<90);w=im.width;m[:,:int(w*.45)]=False;m[:int(im.height*.14)]=False;m[int(im.height*.6):]=False
    ys,xs=np.nonzero(m);return xs.min(),xs.max(),ys.min(),ys.max()
def diff(a,b):
    w=a.width;x=int(w*.52);return float(np.abs(np.asarray(a)[:,x:].astype(int)-np.asarray(b)[:,x:].astype(int)).mean())
def moved(a,b):
    # Film grain differs per frame by under 8 levels a channel. Count only visible change.
    w=a.width;x=int(w*.52);return float((np.abs(np.asarray(a)[:,x:].astype(int)-np.asarray(b)[:,x:].astype(int)).sum(2)>24).mean())
def pick(g,label):
    g.click('.settings-button');g.click(f'dialog.settings fieldset:first-of-type label:has-text("{label}")');g.keyboard.press("Escape");g.evaluate("document.activeElement.blur()");g.mouse.move(700,60);g.wait_for_timeout(450)
fail=[]
def ok(n,c,v=''):
    print('ok  ' if c else 'FAIL',n,v,flush=True);c or fail.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
    for w,h in [(1536,730),(1920,945),(1440,900)]:
        r={}
        for m in ['full','reduced']:
            c=b.new_context(viewport={'width':w,'height':h});c.add_init_script(P%m+";sessionStorage.setItem('opened','1')");g=c.new_page();g.goto(base);g.wait_for_selector('canvas[data-ready]');g.wait_for_timeout(1000);r[m]=shot(g);r[m].save(f'{out}/{w}x{h}-{m}.png');c.close()
        d={k:disc(v) for k,v in r.items()}
        ok(f'{w}x{h} disc width full/reduced',abs((d["full"][1]-d["full"][0])-(d["reduced"][1]-d["reduced"][0]))<=6,[int(d[k][1]-d[k][0]) for k in d])
    c=b.new_context(viewport={'width':1440,'height':900});c.add_init_script("if(!localStorage.getItem('curious-prefs')){"+P%'reduced'+"};sessionStorage.setItem('opened','1')");g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.goto(base);g.wait_for_selector('canvas[data-ready]');g.wait_for_timeout(700)
    g.mouse.move(700,60);g.wait_for_timeout(300);first=shot(g);g.evaluate("window.C=document.querySelector('.scene-bg canvas')")
    for i in range(8):pick(g,'Full' if i%2==0 else 'Reduced')
    now=shot(g);ok('8 switches return to the same frame (visible pixels changed)',moved(first,now)==0,[moved(first,now),'mean',round(diff(first,now),3)])
    ok('canvas never remounted',g.evaluate("window.C===document.querySelector('.scene-bg canvas')&&window.C.isConnected"))
    # interrupt a print
    pick(g,'Full');g.click('.print');g.wait_for_timeout(260);g.evaluate("window.scrollTo(0,document.body.scrollHeight)");g.wait_for_timeout(900)
    beat=g.evaluate("document.querySelector('.scene-bg canvas').dataset.beat")
    # interrupt the call from the OS preference side
    g.evaluate("localStorage.setItem('curious-prefs','{\"motion\":\"reduced\",\"graphics\":1}');window.dispatchEvent(new StorageEvent('storage',{key:'curious-prefs'}))");g.wait_for_timeout(500)
    s=g.evaluate("({...document.querySelector('.scene-bg canvas').dataset})");ok('call interrupted mid-take settles on the held pose',s.get('call')=='hold' and s.get('beat')=='answer',[beat,s.get('call'),s.get('beat')]);shot(g).save(out+'/call-reduced.png')
    g.evaluate("window.scrollTo({top:0,behavior:'instant'})");g.mouse.move(700,60)
    g.locator('.scene-bg canvas[data-frame="0"]:not([data-call])').wait_for(timeout=5000)
    g.wait_for_timeout(700);now=shot(g)
    now.save(out+'/returned.png')
    first.save(out+'/initial.png')
    print('Returned state',g.evaluate("()=>[scrollY,document.querySelector('dialog[open]')?.className,document.querySelector('.scene-bg canvas').dataset]"))
    ok('back at the hero after interruptions, same frame',moved(first,now)==0,[moved(first,now),'mean',round(diff(first,now),3)])
    ok('no page errors',not errs,errs[:2]);c.close()
    # OS preference honoured, explicit Full overrides
    c=b.new_context(viewport={'width':1280,'height':800},reduced_motion='reduce');g=c.new_page();g.goto(base);g.wait_for_selector('canvas[data-ready]');ok('OS reduced motion honoured by default',g.evaluate("document.documentElement.dataset.motion")=='reduced')
    pick(g,'Full');ok('explicit Full overrides the OS',g.evaluate("document.documentElement.dataset.motion")=='full');g.goto(base+'review/');ok('choice persists on another page',g.evaluate("document.documentElement.dataset.motion")=='full');b.close()
print('FAILED' if fail else 'PASS',fail);sys.exit(bool(fail))
