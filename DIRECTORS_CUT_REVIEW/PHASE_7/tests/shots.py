# usage: shots.py outdir base job.json ; jobs: [{name,size,path,prefs,steps:[["click",sel],["wait",ms],["eval",js],["hover",sel],["key",k]],full}]
import sys,json,concurrent.futures as cf
from playwright.sync_api import sync_playwright
out,base,jobs=sys.argv[1],sys.argv[2],json.load(open(sys.argv[3],encoding='utf8'))
def run(chunk):
    log=[]
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio'])
        for j in chunk:
            w,h=map(int,j['size'].split('x'))
            c=b.new_context(viewport={'width':w,'height':h},has_touch=w<800,is_mobile=w<800,device_scale_factor=j.get('dpr',1),reduced_motion=j.get('os','no-preference'))
            if 'prefs' in j:c.add_init_script("if(!localStorage.getItem('curious-prefs'))localStorage.setItem('curious-prefs','%s')"%json.dumps(j['prefs']))
            g=c.new_page();g.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and log.append(j['name']+' '+m.text[:300]));g.on('pageerror',lambda e:log.append(j['name']+' PAGEERROR '+str(e)[:400]))
            g.goto(base+j.get('path',''))
            try:
                if not j.get('nogl'):g.wait_for_selector('canvas[data-ready]',timeout=15000)
                g.wait_for_timeout(j.get('settle',1100))
                for s in j.get('steps',[]):
                    k,v=s[0],s[1]
                    if k=='click':g.click(v,timeout=5000)
                    elif k=='hover':g.hover(v,timeout=5000)
                    elif k=='wait':g.wait_for_timeout(v)
                    elif k=='eval':
                        r=g.evaluate(v); r is not None and log.append(j['name']+' = '+json.dumps(r,ensure_ascii=False))
                    elif k=='key':g.keyboard.press(v)
                    elif k=='shot':g.screenshot(path=out+'/'+v+'.png')
            except Exception as e:log.append(j['name']+' FAIL '+str(e)[:300])
            g.screenshot(path=out+'/'+j['name']+'.png',full_page=j.get('full',False));c.close()
        b.close()
    return log
import os
n=min(int(os.environ.get("WORKERS","1")),len(jobs))
with cf.ThreadPoolExecutor(n) as x:
    for l in x.map(run,[jobs[i::n] for i in range(n)]):
        for r in l:print(r)
