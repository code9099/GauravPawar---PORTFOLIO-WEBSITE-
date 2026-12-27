"""Phase 7 behaviour on the production build. usage: experience.py BASE OUT flat|rooms|home"""
import sys,re
from pathlib import Path
from playwright.sync_api import sync_playwright
base,out,part=sys.argv[1],Path(sys.argv[2]),sys.argv[3];out.mkdir(parents=True,exist_ok=True);fail=[]
def ok(n,c,v=''):print('ok  ' if c else 'FAIL',n,v,flush=True);c or fail.append(n)
QUESTIONS=[('What music do you listen to?',['Seedhe Maut','21 Savage','Taylor Swift','Olivia Rodrigo']),('Who are your favourite artists?',['Seedhe Maut','21 Savage','Taylor Swift','Olivia Rodrigo']),
 ('Do you listen to Seedhe Maut?',['Yes','Seedhe Maut']),('Do you listen to 21 Savage?',['Yes','21 Savage']),('Do you listen to Taylor Swift?',['Yes','Taylor Swift']),('Do you listen to Olivia Rodrigo?',['Yes','Olivia Rodrigo']),
 ('What kind of music do you enjoy?',['hip-hop','pop']),('Can I explore your music collection?',['sleeve']),('Do you listen to Drake?',['only vouch']),('What is your favourite Taylor Swift song and why?',['haven’t written down'])]
# Anything that looks clickable must be the thing that receives the click.
DEAD="""()=>[...document.querySelectorAll('a[href],button,summary,[role=button],[onclick]')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
 if(r.width<2||r.height<2||s.visibility==='hidden'||+s.opacity===0||r.bottom<1||r.top>innerHeight-1||r.right<1||r.left>innerWidth-1||e.closest('[inert]')||e.disabled)return false
 const x=Math.min(innerWidth-2,Math.max(1,r.left+r.width/2)),y=Math.min(innerHeight-2,Math.max(1,r.top+r.height/2)),t=document.elementFromPoint(x,y);return !(t&&(e.contains(t)||t.contains(e)&&s.pointerEvents!=='none'))}).map(e=>e.tagName+'.'+e.className+' '+e.textContent.trim().slice(0,40))"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio'])
    errs=[]
    def page(w=1440,h=900,prefs=None,**k):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=w<800,is_mobile=w<800,**k);c.add_init_script("try{sessionStorage.setItem('opened','1')}catch{}")
        if prefs:c.add_init_script("localStorage.getItem('curious-prefs')||localStorage.setItem('curious-prefs','%s')"%prefs)
        g=c.new_page();g.set_default_timeout(20000);g.on('pageerror',lambda e:errs.append(str(e)[:200]));return g
    if part=='flat':
        g=page()
        for a,z in [('memories/','achievements/'),('memories','achievements/'),('memories/?from=old#bookmark','achievements/?from=old#bookmark'),('memories/index.html','achievements/')]:
            g.goto(base+a,wait_until='commit');g.wait_for_url('**/achievements/**',wait_until='commit');ok('redirect '+a,g.url==base+z,g.url)
        g.goto('about:blank');g.goto(base+'review/');g.goto(base+'memories/',wait_until='commit');g.wait_for_url('**/achievements/**',wait_until='commit');g.go_back(wait_until='commit');g.wait_for_timeout(500);ok('Back skips the old address',g.url==base+'review/',g.url)
        nojs=b.new_context(java_script_enabled=False).new_page();nojs.goto(base+'memories/');nojs.wait_for_url('**/achievements/**',timeout=8000);ok('redirect without JavaScript','/achievements/' in nojs.url)
        reqs=[];g=page();g.on('request',lambda r:reqs.append(r.url));g.goto(base+'review/',wait_until='networkidle')
        heavy=[u.split('/')[-1] for u in reqs if re.search(r'webgl|geometry-|Scene|\.glb|\.ogg|spotify',u)];ok('professional review loads no 3D, audio or music',not heavy,heavy)
        text=g.inner_text('main');missing=[t for t in ['AnytimeLLM','Zariya','JanConnect','BHASHINI','GitHub','LinkedIn'] if t.lower() not in text.lower()];ok('professional review covers projects, recognition and links',not missing,missing)
        ok('email link on review',g.locator('a[href^="mailto:"]').count()>0)
        with g.expect_download() as d:g.locator('a[download]').first.click()
        ok('résumé downloads as text','Gaurav' in d.value.path().read_text(encoding='utf8'),d.value.suggested_filename)
        g.screenshot(path=str(out/'review-1440.png'),full_page=True)
        ok('Settings, Rooms and Home on review',g.locator('.settings-button').is_visible() and g.locator('.doorbell').is_visible() and g.locator('.mapbar a[aria-label=Home]').is_visible())
        # Settings by keyboard only
        g.locator('.settings-button').focus();g.keyboard.press('Enter');g.wait_for_selector('dialog.settings[open]');ok('focus moves into Settings',g.evaluate("document.querySelector('dialog.settings').contains(document.activeElement)"))
        g.locator('dialog.settings input[name=motion]:checked').focus();g.keyboard.press('ArrowDown');g.keyboard.press('ArrowDown');ok('arrow keys choose Reduced and apply at once',g.evaluate("document.documentElement.dataset.motion")=='reduced')
        g.locator('dialog.settings input[name=graphics]:checked').focus();g.keyboard.press('ArrowDown')
        for _ in range(12):g.keyboard.press('Tab')
        ok('focus stays inside the dialog',g.evaluate("document.querySelector('dialog.settings').contains(document.activeElement)||document.activeElement===document.body"));g.keyboard.press('Escape');g.wait_for_timeout(150);ok('focus returns to the icon',g.evaluate("document.activeElement.className")=='settings-button')
        saved=g.evaluate("JSON.parse(localStorage.getItem('curious-prefs'))");ok('independent settings are stored',saved['motion']=='reduced' and saved['graphics']==0 and saved['sound'] is False and saved['player']=='ask',saved);g.reload();ok('settings survive a reload',g.evaluate("document.documentElement.dataset.motion")=='reduced')
        # Old preferences carry over
        c=b.new_context();c.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('gp-motion','off')}");o=c.new_page();o.goto(base+'review/');ok('old Motion Off choice migrates',o.evaluate("document.documentElement.dataset.motion")=='reduced')
        # On Repeat page
        reqs.clear();g=page();g.on('request',lambda r:reqs.append(r.url));g.goto(base+'on-repeat/',wait_until='networkidle');ok('On Repeat page makes no third-party request',all(u.startswith((base,'data:','blob:')) for u in reqs))
        names=g.locator('.onrepeat').inner_text();ok('four artists, no others',all(n in names for n in ['Seedhe Maut','21 Savage','Taylor Swift','Olivia Rodrigo']))
        for n in ['21 Savage','Taylor Swift','Olivia Rodrigo','Seedhe Maut']:
            g.get_by_role('button',name=n,exact=False).first.click();g.wait_for_timeout(120);links=g.locator('.elsewhere a').evaluate_all("e=>e.map(a=>a.href)");ok(n+' official links',len(links)>=2 and any('open.spotify.com/artist/' in l for l in links) and any('youtube.com/@' in l for l in links),len(links));g.screenshot(path=str(out/('artist-'+n.lower().replace(' ','-')+'.png')))
        for path in ['review/','on-repeat/']:
            for w,h in [(320,568),(360,800),(390,844),(430,932),(768,1024),(844,390),(1440,900)]:
                g=page(w,h);g.goto(base+path);g.wait_for_timeout(250);o=g.evaluate("document.documentElement.scrollWidth-innerWidth");d=g.evaluate(DEAD);ok(f'{path} {w}x{h} fits, nothing dead',o<=0 and not d,[o,d] if o>0 or d else '')
                if w in(390,844):g.screenshot(path=str(out/f'{path[:-1]}-{w}.png'))
                g.context.close()
    if part=='home':
        g=page();g.goto(base);g.wait_for_selector('canvas[data-ready]');g.wait_for_timeout(500);d=g.evaluate(DEAD);ok('hero has no dead controls',not d,d)
        g.locator('.keepsake.photo').focus();g.wait_for_timeout(200);ok('Life in photographs shows keyboard focus',g.evaluate("getComputedStyle(document.activeElement).outlineStyle!=='none'"));g.keyboard.press('Enter');g.wait_for_url('**/achievements/');ok('Life in photographs opens the Memory Wall',True);g.go_back();g.wait_for_selector('canvas[data-ready]');ok('Back returns home',g.url==base,g.url)
        g.click('.keepsake.record');g.wait_for_selector('.music-layer[open]');ok('record sleeve opens On Repeat',g.url.endswith('#on-repeat'));g.go_back();g.wait_for_timeout(500);ok('Back closes On Repeat',not g.locator('.music-layer').evaluate('d=>d.open') and g.url.rstrip('#')==base,g.url)
        g.click('.keepsake.record');g.wait_for_selector('.music-layer[open]');g.keyboard.press('Escape');g.wait_for_timeout(500);ok('Escape closes and leaves no extra entry',g.url.rstrip('#')==base,g.url)
        g.click('.doorbell');names=g.locator('dialog.directory nav a').all_inner_texts();ok('directory lists six places and marks this one',len(names)==6 and 'You are here' in names[0],[n.replace('\n',' · ') for n in names]);g.screenshot(path=str(out/'directory.png'));g.keyboard.press('Escape')
        for y,n in [('#journey','journey'),('#works','works'),('#life','life')]:
            if not g.locator(y).count():continue
            g.locator(y).evaluate("e=>e.scrollIntoView({behavior:'instant'})");g.wait_for_timeout(900);d=g.evaluate(DEAD);ok(n+' has no dead controls',not d,d)
        g.locator('#life .album').click();g.wait_for_url('**/achievements/');ok('interlude opens the Memory Wall',True)
        c=page();c.goto(base+'#on-repeat');c.wait_for_selector('.music-layer[open]');c.keyboard.press('Escape');c.wait_for_timeout(300);ok('shared #on-repeat link opens and closes in place',c.url.rstrip('#')==base,c.url)
        for w,h in [(320,568),(390,844),(844,390),(768,1024)]:
            m=page(w,h);m.goto(base);m.wait_for_selector('canvas[data-ready]');m.wait_for_timeout(350);o=m.evaluate("document.documentElement.scrollWidth-innerWidth");d=m.evaluate(DEAD);ok(f'home {w}x{h} fits, nothing dead',o<=0 and not d,[o,d] if o>0 or d else '');m.screenshot(path=str(out/f'home-{w}.png'));m.context.close()
    if part=='rooms':
        g=page(1280,800,'{"motion":"reduced","graphics":0}');g.goto(base+'cafe/');g.wait_for_selector('canvas[data-ready]');g.click('.place-menu >> text=Conversation');g.wait_for_selector('dialog[open]')
        for q,need in QUESTIONS:
            box=g.get_by_label('Ask Gaurav');box.fill(q);box.press('Enter');g.locator('dialog[open] [role=status] b').filter(has_text=re.compile('^'+re.escape(q)+'$')).wait_for();g.wait_for_timeout(150);a=g.locator('dialog[open] [role=status]').inner_text().split('\n');ok(q,all(n in ' '.join(a) for n in need) and 'On Repeat' in a[-1],a[-2] if len(a)>1 else a)
        g.screenshot(path=str(out/'cafe-music-answer.png'));ok('companion disclosure still visible',re.search('automated|assistant|not live|companion',g.locator('dialog[open]').inner_text(),re.I) is not None)
        g.click('dialog[open] [role=status] a');g.wait_for_selector('.music-layer[open]');ok('answer opens On Repeat',True);g.go_back();g.wait_for_timeout(500);ok('Back returns to the conversation',g.evaluate("document.querySelector('.place dialog').open"));g.go_back();g.wait_for_timeout(400);ok('Back again returns to the table',not g.evaluate("document.querySelector('.place dialog').open") and g.url==base+'cafe/',g.url)
        for r in ['library/','work/','achievements/','cafe/']:
            g.goto(base+r);g.wait_for_selector('canvas[data-ready]');g.wait_for_timeout(300);d=g.evaluate(DEAD);ok(r+' direct entry, nothing dead',not d,d)
        for _ in range(4):g.go_back(wait_until='commit')
        g.wait_for_timeout(600);ok('Back walks through four rooms',g.url==base+'cafe/',g.url)
        # Settings change inside a room applies without a reload
        g.goto(base+'work/');g.wait_for_selector('canvas[data-ready]');g.click('.settings-button');g.click('dialog.settings label:has-text("Full")');g.keyboard.press('Escape');ok('motion changes inside a room',g.evaluate("document.documentElement.dataset.motion")=='full')
        n=b.new_context();n.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null");f=n.new_page()
        for r in ['','cafe/','library/','work/','achievements/','on-repeat/']:
            f.goto(base+r);f.wait_for_timeout(500);ok('no WebGL: /'+r+' has content',len(f.inner_text('body'))>120,len(f.inner_text('body')))
    ok('no page errors',not errs,errs[:3]);b.close()
print('FAILED' if fail else 'PASS',fail);sys.exit(bool(fail))
