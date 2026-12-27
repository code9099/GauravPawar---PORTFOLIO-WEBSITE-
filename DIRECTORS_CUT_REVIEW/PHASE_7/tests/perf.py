# usage: perf.py base out.json WxH runs path...  cold = fresh context, warm = reload in same context
import sys,json,statistics as st
from playwright.sync_api import sync_playwright
base,out,size,runs=sys.argv[1:5];w,h=map(int,size.split('x'));runs=int(runs)
INIT="""window.M={long:0,ready:0,lcp:0};
new PerformanceObserver(l=>{for(const e of l.getEntries())M.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())M.long+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});
new MutationObserver(()=>{if(!M.ready&&document.querySelector('canvas[data-ready]'))M.ready=performance.now()}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-ready']})"""
res={}
with sync_playwright() as p:
    for path in sys.argv[5:]:
        rows={'cold':[],'warm':[]}
        for i in range(runs):
            b=p.chromium.launch(channel="chrome",args=["--use-angle=d3d11","--ignore-gpu-blocklist"]) # A fresh profile: no cached shaders, like a first visit.
            c=b.new_context(viewport={'width':w,'height':h},has_touch=w<800);g=c.new_page();g.add_init_script(INIT)
            for kind in rows:
                g.goto(base+path,wait_until='load') if kind=='cold' else g.reload(wait_until='load')
                g.locator('canvas[data-ready]').first.wait_for(timeout=30000)
                assert g.evaluate('M.ready') > 0
                g.wait_for_timeout(500)
                rows[kind].append(g.evaluate("({fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0,lcp:M.lcp,ready:M.ready,blocked:M.long,kb:performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0)/1024})"))
            b.close()
        res[path or 'home']={k:{m:{'median':round(st.median(r[m] for r in v)),'max':round(max(r[m] for r in v))} for m in v[0]} for k,v in rows.items()}
        print(path or 'home',json.dumps(res[path or 'home']),flush=True)
json.dump(res,open(out,'w'),indent=1)
