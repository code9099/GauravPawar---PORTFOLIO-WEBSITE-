"""Accessibility and layout sweep. access.py BASE OUT.json [axe.min.js] [pages,comma]
Structure, names, contrast on solid backgrounds, target sizes and overflow. axe-core is used only when a local copy is given."""
import sys,json
from playwright.sync_api import sync_playwright
BASE,OUT=sys.argv[1:3];AXE=sys.argv[3] if len(sys.argv)>3 and sys.argv[3]!='-' else None
PAGES=sys.argv[4].split(',') if len(sys.argv)>4 else ['','cafe/','library/','work/','achievements/','on-repeat/','review/']
SIZES=[(1280,800,1),(390,844,3),(320,568,2),(844,390,3),(1024,768,2),(1920,1080,1)]
JS="""()=>{
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[inert],[aria-hidden=true]')};
 const name=e=>(e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')||'').split(' ').map(i=>document.getElementById(i)?.textContent||'').join('')||e.innerText||e.querySelector('img')?.alt||e.title||'').trim();
 const H=[...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(h=>+h.tagName[1]);
 const skips=H.filter((h,i)=>i&&h>H[i-1]+1).length;
 const act=[...document.querySelectorAll('a[href],button,input,select,summary,[tabindex="0"]')].filter(vis);
 return {title:document.title,lang:document.documentElement.lang,main:document.querySelectorAll('main').length,h1:document.querySelectorAll('h1').length,skips,
  noAlt:[...document.images].filter(i=>!i.hasAttribute('alt')).length,
  unnamed:act.filter(e=>!name(e)&&!(e.labels&&e.labels.length)).map(e=>e.outerHTML.slice(0,90)),
  small:act.filter(e=>{const r=(e.type==='radio'||e.type==='checkbox'||e.type==='range')?(e.closest('label')||e).getBoundingClientRect():e.getBoundingClientRect();return r.width<24||r.height<24}).map(e=>name(e).slice(0,28)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)),
  overflow:document.documentElement.scrollWidth-innerWidth}}"""
R=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
    for w,h,d in SIZES:
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,has_touch=w<1100,is_mobile=w<900);g=c.new_page()
        for path in PAGES:
            g.goto(BASE+path,wait_until='domcontentloaded')
            try:g.wait_for_selector('h1',state='attached',timeout=15000)
            except Exception:pass
            g.wait_for_timeout(700);r=g.evaluate(JS);r.update(page='/'+path,size=f'{w}x{h}@{d}')
            if AXE and w in(1280,390):
                g.wait_for_timeout(2500)
                g.evaluate(open(AXE,encoding="utf8").read()+"\n;void 0");v=g.evaluate("axe.run(document,{resultTypes:['violations','incomplete']}).then(r=>({v:r.violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target.join(' ')+' | '+(n.any[0]?.message||n.failureSummary||'').slice(0,150))]),i:r.incomplete.map(v=>[v.id,v.nodes.length])}))");r['axe']=v['v'];r['review']=v['i']
            R.append(r);bad={k:r[k] for k in('unnamed','small') if r[k]}
            flags=[k for k,x in dict(h1=r['h1']!=1,main=r['main']!=1,skips=r['skips'],noAlt=r['noAlt'],lang=not r['lang'],overflow=r['overflow']>0).items() if x]
            print(r['size'],r['page'],flags or 'ok',bad or '',json.dumps(r['axe'],ensure_ascii=False)[:900] if r.get('axe') else '',flush=True)
        c.close()
    b.close()
json.dump(R,open(OUT,'w',encoding='utf8'),indent=1,ensure_ascii=False)
