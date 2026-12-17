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
 if 'rig' in sys.argv:
  p=page()
  load(p,'v2')
  result=p.evaluate('''async()=>{
   const {createRig,release}=await import('/src/scene/rig.ts'),rig=await createRig()
   const find=name=>rig.scene.getObjectByName(name)
   const stand=find('DeskStand'),arm=find('CallShoulder'),wrist=find('CallWrist'),phone=find('CallDevice')
   const origin=stand.position.clone(),v=origin.clone()
   const samples=[],states=new Set()
   let prev=null,maxStep=0,armError=0,drift=0
   const clip=rig.call
   for(let j=0;j<=1012;j++){
     const t=1-Math.abs(1-j/506)
     clip.time=t*clip.getClip().duration;rig.mixer.update(0);rig.contact.update(true,t)
     states.add(rig.contact.owner(t,j>506))
     armError=Math.max(armError,Math.abs(arm.scale.y-1.79),Math.abs(wrist.scale.y-2.11))
     drift=Math.max(drift,stand.position.distanceTo(origin))
     const pos=rig.contact.screen
     if(prev)maxStep=Math.max(maxStep,pos.distanceTo(prev))
     prev=pos.clone()
     if(j<=506)samples.push(pos.clone())
     else if(pos.distanceTo(samples[1012-j])>1e-4)throw Error('reverse')
     if(!Number.isFinite(v.copy(pos).length()+phone.position.length()))throw Error('invalid sample')
   }
   release(rig.scene)
   return {maxStep,armError,drift,states:[...states],samples:1013}
  }''')
  print(result)
  assert result['drift']==0 and result['armError']<.001 and len(result['states'])==7 and result['maxStep']<.06
  (root/'kinematics.json').write_text(json.dumps(result,indent=2))
  p.context.close()
 if 'measure' in sys.argv:
  results={}
  for version in ['v2','mobile']:
   p=page() if version=="v2" else page(390,844)
   p.add_init_script("""window.samples=[];let frame=0;function tick(t){frame=t;requestAnimationFrame(tick)}requestAnimationFrame(tick);
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const proto=WebGL2RenderingContext.prototype,draw=proto[name];
    proto[name]=function(...args){let entry=samples.at(-1);if(entry?.[0]!==frame)samples.push(entry=[frame,0]);entry[1]++;return draw.apply(this,args)}
   }""")
   load(p,'v2')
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
  for name in ['phone','mobile-phone','studio','reverse']:
   p=page(390,844,True) if name=='mobile-phone' else page(1080,675,True)
   load(p,'v2')
   p.wait_for_timeout(2500)
   if name=='studio':
    p.locator('.print').click()
    p.wait_for_selector('.proof[open]')
    p.wait_for_timeout(1100)
    p.locator('.another').click()
    p.wait_for_selector('.proof[open]')
    p.wait_for_timeout(1100)
    p.keyboard.press('Escape')
    p.locator('#focus-1').evaluate("e=>e.scrollIntoView({behavior:'smooth'})")
    p.wait_for_timeout(2000)
    p.locator('.reveal').first.click()
    p.wait_for_timeout(1650)
    p.locator('#focus-2').evaluate("e=>e.scrollIntoView({behavior:'smooth'})")
    p.wait_for_timeout(2100)
   elif 'phone' in name:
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
