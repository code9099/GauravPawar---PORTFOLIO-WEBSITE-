from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
root=Path(__file__).parent
url='http://127.0.0.1:5192/?portrait='
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 def page(w=1280,h=800,video=False):
  size=dict(width=w,height=h)
  p=b.new_page(viewport=size,**(dict(record_video_dir=root/'recordings',record_video_size=size) if video else {}))
  p.on('pageerror',lambda e:print(e))
  p.on('console',lambda m:print(m.text[:350]) if m.type=='error' else None)
  return p
 def load(p,args):
  p.goto(url+args,timeout=45000)
  p.wait_for_selector('canvas[data-ready]',timeout=45000)
 def snap(name,args,clip=None):
  load(p,args)
  if 'angle' in args: p.add_style_tag(content='main,footer,header,nav,.grain{visibility:hidden}canvas,canvas *{visibility:visible}')
  p.wait_for_timeout(1200)
  p.screenshot(path=root/'screenshots'/(name+'.png'),clip=clip)
  print(name)
 if 'still' in sys.argv:
  p=page()
  for name,opts in [('front','0'),('open','0&jawOpen=1'),('three-quarter','42'),('profile','90'),('smile','0&smileLeft=1&smileRight=.8&browOuterUpRight=1')]:
   snap(name,'v2&pose=3.24&angle='+opts,dict(x=300,y=0,width=680,height=800))
  snap('hair','v2&pose=3.24&angle=12',dict(x=300,y=0,width=680,height=400))
  snap('before-front','classic&pose=3.24&angle=0',dict(x=300,y=0,width=680,height=800))
  snap('funnel','v2&pose=3.24&angle=20&mouthFunnel=1',dict(x=300,y=0,width=680,height=800))
  p.set_viewport_size(dict(width=1440,height=900))
  load(p,'v2&pose=3.24')
  p.locator('#focus-1').evaluate("e=>e.scrollIntoView({behavior:'instant'})")
  p.wait_for_selector('canvas[data-frame="50"]')
  p.screenshot(path=root/'screenshots/eyes.png',clip=dict(x=10,y=190,width=780,height=370))
  p.set_viewport_size(dict(width=1280,height=800))
  for version in ['classic','v2']: snap(version,version+'&pose=3.24')
  snap('contact','v2&pose=3.24&call=1#contact')
  p.set_viewport_size(dict(width=390,height=844))
  for version in ['classic','v2']: snap('mobile-'+version,version+'&pose=3.24')
  snap('mobile-contact','v2&pose=3.24&call=1#contact')
  p.context.close()
 if 'measure' in sys.argv:
  results={}
  for version in ['classic','v2']:
   p=page()
   p.add_init_script("""window.samples=[];let frame=0;function tick(t){frame=t;requestAnimationFrame(tick)}requestAnimationFrame(tick);
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const proto=WebGL2RenderingContext.prototype,draw=proto[name];
    proto[name]=function(...args){let entry=samples.at(-1);if(entry?.[0]!==frame)samples.push(entry=[frame,0]);entry[1]++;return draw.apply(this,args)}
   }""")
   load(p,version)
   p.wait_for_timeout(3500)
   p.evaluate("""async()=>{samples.length=0;const start=performance.now();while(true){const t=Math.min(1,(await new Promise(requestAnimationFrame)-start)/6500);scrollTo({top:innerHeight*2*(1-Math.cos(t*Math.PI*2)),behavior:'instant'});if(t===1)break}}""")
   data=p.evaluate("""async()=>{const c=document.querySelector('canvas'),frames=samples.slice(1,-1),dt=frames.slice(1).map(([t],i)=>t-frames[i][0]).sort((a,b)=>a-b);
    const {createRig,release}=await import('/src/scene/rig.ts'),rig=await createRig()
    let meshes=0,tris=0,morphs=0,keys=new Set()
    rig.scene.traverse(m=>{if(!m.isMesh)return;meshes++;let g=m.geometry;tris+=(g.index?.count??g.attributes.position.count)/3*(m.count||1)
     if(m.morphTargetInfluences){morphs++;for(let a of g.morphAttributes.position){
      if(!a.array.every(Number.isFinite)||!a.array.some((v,i)=>v!==g.attributes.position.array[i]))throw Error('invalid '+a.name)
      if(a.name)keys.add(a.name)
     }}});
    release(rig.scene)
    return {meshes,tris,morphs,keys:[...keys],quality:c.dataset.quality||'initial',width:c.width,height:c.height,frames:frames.length,meanCalls:frames.reduce((a,b)=>a+b[1],0)/frames.length,p95:dt[Math.floor(dt.length*.95)],fps:1000*dt.length/dt.reduce((a,b)=>a+b,0)}}""")
   print(version,data)
   results[version]=data
   p.context.close()
  sys.path.insert(0,str(root.parent/'app/blender'))
  sys.dont_write_bytecode=True
  from portrait_contract import CHANNELS
  assert set(results['v2']['keys'])==CHANNELS
  (root/'measurements.json').write_text(json.dumps(results,indent=2))
 if 'video' in sys.argv:
  for name in ['phone','reverse']:
   p=page(960,600,True)
   load(p,'v2')
   p.wait_for_timeout(2500)
   if name=='phone':
    p.locator('footer').evaluate("e=>e.scrollIntoView({behavior:'instant'})")
    p.wait_for_selector('canvas[data-call=hold]',timeout=60000)
    p.wait_for_timeout(1500)
   else:
    for ratio in [.65,1,.84,.3,1,0]:
     p.evaluate("t=>scrollTo({top:t*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'})",ratio)
     p.wait_for_timeout(760)
    p.wait_for_timeout(2500)
   p.context.close()
   Path(p.video.path()).replace(root/'recordings'/(name+'.webm'))
   print(name)
 b.close()
