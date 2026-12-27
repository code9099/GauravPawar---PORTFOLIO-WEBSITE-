"""Record short clips, one browser and one clip at a time. record.py BASE OUTDIR clip[,clip]
Clips: desktop mobile settings photographs on-repeat player navigation review"""
import sys,time
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE,OUT=sys.argv[1],Path(sys.argv[2]);OUT.mkdir(parents=True,exist_ok=True);NAMES=sys.argv[3].split(',');TAG=sys.argv[4] if len(sys.argv)>4 else ''
SCROLL="([to,ms])=>new Promise(d=>{const a=scrollY,b=Math.max(0,Math.min(to<0?1e9:to,document.documentElement.scrollHeight-innerHeight)),t0=performance.now();const h=document.documentElement;h.style.scrollBehavior='auto';(function f(t){const k=Math.min(1,(t-t0)/ms),e=k<.5?2*k*k:1-2*(1-k)*(1-k);scrollTo(0,a+(b-a)*e);k<1?requestAnimationFrame(f):(h.style.scrollBehavior='',d())})(t0)})"
def ready(g,ms=900):g.wait_for_selector('canvas[data-ready]',timeout=30000);g.wait_for_timeout(ms)
def scroll(g,to,ms):g.evaluate(SCROLL,[to,ms])
def desktop(g):
    g.goto(BASE);ready(g,1500);g.mouse.move(300,200);g.wait_for_timeout(500);g.mouse.move(900,300,steps=14);g.wait_for_timeout(500);scroll(g,-1,15000);g.wait_for_timeout(5200)
def mobile(g):
    g.goto(BASE);ready(g,1500);scroll(g,-1,12000);g.wait_for_timeout(5200);scroll(g,0,1500);g.locator('.doorbell').first.tap();g.wait_for_timeout(1500);g.locator('dialog.directory nav a[href*="cafe/"]').tap();g.wait_for_url('**/cafe/');ready(g,2600)
    for _ in range(2):g.get_by_label('Step back').tap();g.wait_for_timeout(500)
def motion(g,label):
    g.locator('.settings-button:visible').first.click();g.wait_for_timeout(800);g.locator('dialog.settings label').filter(has_text=label).first.click();g.wait_for_timeout(1300);g.keyboard.press('Escape');g.wait_for_timeout(1300)
def settings(g):
    g.goto(BASE);ready(g,1300);motion(g,'Reduced');motion(g,'Full');motion(g,'Reduced');g.goto(BASE+'cafe/');ready(g,1300);motion(g,'Full')
def photographs(g):
    g.goto(BASE);ready(g,1200);g.hover('.keepsake.photo');g.wait_for_timeout(700);g.click('.keepsake.photo');g.wait_for_url('**/achievements/');ready(g,1500);g.get_by_role('button',name='Enter the exhibition').click();g.wait_for_timeout(2500);g.go_back(wait_until='commit');g.wait_for_timeout(600);g.url.rstrip('#')!=BASE and g.go_back(wait_until='commit');ready(g,1200)
def onrepeat(g):
    g.goto(BASE);ready(g,1000);g.hover('.keepsake.record');g.wait_for_timeout(600);g.click('.keepsake.record');g.wait_for_selector('.music-layer[open]');g.wait_for_timeout(1300)
    for i in(1,2,3,0):g.locator('.shelf button').nth(i).click();g.wait_for_timeout(1500)
    g.keyboard.press('Escape');g.wait_for_timeout(900)
def player(g):
    g.goto(BASE+'cafe/');ready(g,2600);g.click('.place-menu >> text=Record player');g.wait_for_selector('dialog[open]');g.wait_for_timeout(1700);g.click('text=Flip through the records');g.wait_for_selector('.music-layer[open]');g.wait_for_timeout(900);g.click('text=Load the Spotify player')
    g.wait_for_function("document.querySelector('.onrepeat').dataset.status==='ready'",timeout=20000);g.wait_for_timeout(700);f=next(f for f in g.frames if 'spotify.com/embed' in f.url);f.click('[data-testid=play-pause-button]',timeout=9000);g.wait_for_function("document.querySelector('.onrepeat').dataset.status==='playing'",timeout=15000);g.wait_for_timeout(1200);g.click('.music-close');g.wait_for_timeout(4200);g.click('text=Lift the needle');g.wait_for_timeout(2600)
def navigation(g):
    g.goto(BASE);ready(g,900)
    for r in('library','work'):
        g.locator('.doorbell:visible').first.click();g.wait_for_timeout(1000);g.locator(f'dialog.directory nav a[href*="{r}/"]').first.click();g.wait_for_url(f'**/{r}/');ready(g,1500)
    g.go_back(wait_until='commit');ready(g,1000);g.go_back(wait_until='commit');ready(g,900)
def review(g):
    g.goto(BASE);ready(g,900);g.click('text=Quick review');g.wait_for_url('**/review/');g.wait_for_timeout(1500);scroll(g,-1,6500);g.wait_for_timeout(800);g.click('text=Visit the Workshop');g.wait_for_url('**/work/');ready(g,1200)
RUN=dict(desktop=desktop,mobile=mobile,settings=settings,photographs=photographs,**{'on-repeat':onrepeat},player=player,navigation=navigation,review=review);bad=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio'])
    for n in NAMES:
        w,h=(390,844) if n=='mobile' else(1280,720);t=time.time();c=b.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,record_video_dir=str(OUT/'raw'),record_video_size={'width':w,'height':h});g=c.new_page();g.set_default_timeout(20000);err=[];g.on('pageerror',lambda e:err.append(str(e)[:200]))
        try:RUN[n](g);r='ok  '
        except Exception as e:r='FAIL';bad=1;err.append(str(e)[:260])
        v=g.video;c.close();f=OUT/f'{TAG}{n}.webm';v.save_as(str(f));v.delete();print(r,n,f'{time.time()-t:.0f}s',f'{f.stat().st_size//1024} KB',err,flush=True)
    b.close()
sys.exit(bad)
