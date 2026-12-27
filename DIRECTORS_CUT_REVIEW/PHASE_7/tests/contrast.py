"""Measured text contrast. contrast.py BASE OUT.json [pages,comma]
Compares each text colour with the pixels actually painted around it (text hidden, page re-captured), so photographs and 3D count."""
import sys,json,io
from PIL import Image
from playwright.sync_api import sync_playwright
BASE,OUT=sys.argv[1:3];PAGES=sys.argv[3].split(',') if len(sys.argv)>3 else ['','cafe/','library/','work/','achievements/','on-repeat/','review/']
JS="""()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(e.closest('[aria-hidden=true],[inert],noscript,script,style'))continue;const s=getComputedStyle(e);if(s.visibility==='hidden')continue;
  const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect();if(b.width<2||b.height<2||b.bottom<0||b.top>innerHeight||b.right<0||b.left>innerWidth)continue;
  let a=1;for(let p=e;p;p=p.parentElement)a*=+getComputedStyle(p).opacity;if(a<.05)continue;
  const at=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,b.left+b.width/2)),Math.min(innerHeight-1,Math.max(0,b.top+b.height/2)));if(at&&!e.contains(at)&&!at.contains(e))continue;
  o.push({t:t.slice(0,40),c:s.webkitTextFillColor||s.color,a,size:parseFloat(s.fontSize),bold:+s.fontWeight>=700,b:[b.left,b.top,b.right,b.bottom]})}return o}"""
def lum(c):
    f=[(x/255/12.92 if x/255<=.03928 else ((x/255+.055)/1.055)**2.4) for x in c];return .2126*f[0]+.7152*f[1]+.0722*f[2]
def ratio(a,b):
    x,y=sorted((lum(a),lum(b)),reverse=True);return (x+.05)/(y+.05)
R=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
    for w,h in((1280,800),(390,844)):
        c=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce',has_touch=w<700,is_mobile=w<700);g=c.new_page()
        for path in PAGES:
            g.goto(BASE+path)
            try:g.wait_for_selector('canvas[data-ready]' if path not in('achievements/','on-repeat/','review/') else 'h1',timeout=20000)
            except Exception:pass
            g.wait_for_timeout(900);H=g.evaluate('document.documentElement.scrollHeight');low=[];n=0
            for k in range(min(6,max(1,-(-H//h)))):
                g.evaluate('y=>scrollTo({top:y,behavior:"instant"})',k*h);g.wait_for_timeout(450);T=g.evaluate(JS)
                st=g.add_style_tag(content='*{-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}');im=Image.open(io.BytesIO(g.screenshot())).convert('RGB');st.evaluate('e=>e.remove()')
                for t in T:
                    q=t['c'][t['c'].find('(')+1:-1].replace('/',',').split(',')
                    if 'rgb' not in t['c']:continue
                    v=[float(x) for x in q];al=(v[3] if len(v)>3 else 1)*t['a'];x0,y0,x1,y1=t['b'];x0,y0,x1,y1=max(0,x0),max(0,y0),min(w-1,x1),min(h-1,y1)
                    px=sorted((im.getpixel((int(x0+(x1-x0)*i/11),int(y0+(y1-y0)*j/4))) for i in range(12) for j in range(5)),key=lum)
                    # Tenth-percentile case: ignores a stray hairline, keeps real patches.
                    rs=sorted(ratio([v[i]*al+q2[i]*(1-al) for i in range(3)],q2) for q2 in px);r=rs[len(rs)//10];n+=1
                    need=3 if t['size']>=24 or(t['size']>=18.66 and t['bold']) else 4.5
                    if r<need:low.append([t['t'],round(r,2),need,round(t['size'],1)])
            seen=set();low=[x for x in low if not(x[0] in seen or seen.add(x[0]))];R.append(dict(page='/'+path,width=w,checked=n,low=low));print(w,'/'+path,n,'texts; below AA:',low[:14],flush=True)
        c.close()
    b.close()
json.dump(R,open(OUT,'w',encoding='utf8'),indent=1,ensure_ascii=False)
