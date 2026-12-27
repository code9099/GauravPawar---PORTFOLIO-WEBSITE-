import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {roam} from './roam'
import {quality} from './stream'
import {site} from './routes'
import {isStill} from '../store'

const V=T.Vector3
const locations=[[0,-2.1],[-2.62,-2.1],[2.62,-2.1],[0,3.65]]
export function build(canvas:HTMLCanvasElement,open:(i:number,view:string)=>void,ready:()=>void,fail:()=>void){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.025,20)
 const controller=new AbortController(),options={signal:controller.signal}
 const walk=roam(false,controller.signal,true),profile=quality(renderer)
 const textures=new Set<T.Texture>()
 let dirty=true
 const tex=(file:string,color=true)=>{
  const t=new T.TextureLoader().load(site(file),()=>{dirty=true})
  if(color)t.colorSpace=T.SRGBColorSpace
  textures.add(t);return t
 }
 const surface=(color:string,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const steel=surface('#475461',.39,.4),black=surface('#171a1c'),key=surface('#606364'),paper=surface('#ebe0ca'),brass=surface('#c59755',.33,.48)
 const wood=surface('#b58f71')
 wood.map=tex('interiors/wood_table_001-Diffuse.jpg')
 wood.normalMap=tex('interiors/wood_table_001-nor_gl.jpg',false)
 wood.normalScale.setScalar(.32)
 const plaster=surface('#455360')
 plaster.map=tex('interiors/painted_plaster_wall-Diffuse.jpg')
 const bounce=tex('interiors/workshop-bounce.png');bounce.channel=1
 const glow=new T.MeshBasicMaterial({color:0xffdb99})
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 let origin=0,depth=0,side=1
 function add(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,id=-1,view='Trace',angle=0){
  g.rotateY(angle+(side===1?0:Math.PI)).translate(origin+x*side,y,depth+z*side)
  if(id>=0||g.hasAttribute('uv1')){
   const mesh=new T.Mesh(g,m);mesh.userData={id,view};scene.add(mesh)
  }else{
   if(!batches.has(m))batches.set(m,[])
   batches.get(m)!.push(g.index?g.toNonIndexed():g)
  }
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,r=0,id=-1,view='Trace',angle=0){
  add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,id,view,angle)
 }
 for(const [i,x,y,z,w,h,a] of [[0,0,.025,.75,8,7.5,0],[1,-3.95,1.75,.75,7.5,3.5,Math.PI/2],[2,3.95,1.75,.75,7.5,3.5,-Math.PI/2],[3,0,1.75,4.45,8,3.5,Math.PI]]){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv.clone()
  for(let j=0;j<4;j++)uv.setXY(j,.01+i%2*.5+.48*uv.getX(j),.01+Math.floor(i/2)*.5+.48*uv.getY(j))
  g.setAttribute('uv1',uv)
  if(!i)g.rotateX(-Math.PI/2)
  const m=plaster.clone();m.lightMap=bounce;m.lightMapIntensity=3
  if(!i){m.color.set('#70757a');m.roughness=.46}
  add(g,m,x,y,z,-1,'',a)
 }
 box(0,1.75,-3.08,8,3.5,.16,plaster)
 box(0,3.54,.75,8,.09,7.5,black)
 for(let i=-5;i<=5;i++){
  box(i*.73,1.75,-2.99,.012,3.5,.02,black)
  box(i*.73,3.43,.75,.06,.14,7.5,steel)
 }
 for(const x of [-3.68,3.68]){
  for(const z of [-1,1,2.62])box(x,1.4,z,.05,2.8,.06,steel)
  for(let i=0;i<5;i++){
   const h=.44+i*.53
   box(x,h,.81,.48,.043,3.72,wood)
   for(let j=0;j<6;j++)box(x,h+.155,-.74+j*.58,.38,.26,.51,(i+j)%3?steel:black,.018)
  }
 }
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128
 const c=shadowCanvas.getContext('2d')!,gradient=c.createRadialGradient(64,64,4,64,64,63)
 gradient.addColorStop(0,'#090604de');gradient.addColorStop(1,'#09060400');c.fillStyle=gradient;c.fillRect(0,0,128,128)
 const smap=new T.CanvasTexture(shadowCanvas);textures.add(smap)
 const shade=new T.MeshBasicMaterial({map:smap,transparent:true,depthWrite:false})
 const shadow=(x:number,y:number,z:number,w:number,d:number)=>add(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),shade,x,y,z)
 function print(title:string,lines:string[],accent:string){
  const el=document.createElement('canvas');el.width=1024;el.height=576
  const p=el.getContext('2d')!
  p.fillStyle='#10202a';p.fillRect(0,0,1024,576)
  p.fillStyle=accent;p.font='30px monospace';p.fillText('GAURAV PAWAR     /     SYSTEMS',56,70)
  p.fillStyle='#fff7e4';p.font='60px Georgia';p.fillText(title,56,166,920)
  lines.forEach((line,i)=>{p.fillStyle=accent;p.fillRect(60,220+i*80,14,14);p.fillStyle='#dbe4ea';p.font='34px monospace';p.fillText(line,100,240+i*80,870)})
  const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.add(map)
  return new T.MeshBasicMaterial({map})
 }
 const names=['AnytimeLLM','Zariya','JanConnect','Applied AI']
 const labels=[['WhatsApp','Intent','SQL / retrieval','Reply or handoff'],['Speech','Transcript','Listing','Playback'],['Report','Validate','Prioritize','Track'],['Page','Validate','Deduplicate','Sync']]
 locations.forEach(([x,z],i)=>{
  origin=x;depth=z;side=i===3?-1:1
  const accent=['#ffc872','#e49472','#8ac1df','#acceaa'][i]
  const screen=print(names[i],labels[i],accent)
  box(0,.76,0,2.32,.095,1,wood,.018)
  box(0,.696,0,2.19,.042,.89,black)
  for(const dx of [-.99,.99]){
   for(const dz of [-.37,.37])box(dx,.38,dz,.065,.71,.065,steel,.006)
   box(dx,.064,0,.079,.067,.82,black,.01)
   shadow(dx,.027,0,.42,1.5)
  }
  box(0,.37,-.38,2,.06,.05,steel)
  box(0,.812,.22,1.32,.008,.51,black,.004)
  function monitor(dx:number,w:number,m:T.Material,view:string){
   const y=1.28
   box(dx,.827,-.21,.38,.03,.22,steel,.014)
   box(dx,1.06,-.24,.063,.48,.067,steel,.009)
   box(dx,y,-.17,w+.035,w*.5625+.052,.061,black,.018,i,view)
   add(new T.PlaneGeometry(w,w*.5625),m,dx,y,-.138,i,view)
   box(dx+.28,y-w*.28125-.013,-.137,.016,.004,.003,glow)
   shadow(dx,.809,-.2,.77,.43)
   const points=[[dx,1.1,-.245],[dx+.08,.865,-.31],[dx+.24,.83,-.47],[dx+.27,.71,-.53],[dx,.51,-.43]].map(a=>new V(...a))
   add(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.007,7),black,0,0,0)
  }
  if(!i){
   monitor(-.435,1.16,new T.MeshBasicMaterial({map:tex('works/anytimellm.jpg')}),'Product')
   monitor(.655,.91,screen,'Trace')
  }else monitor(0,1.19,screen,'Trace')
  box(0,.829,.246,.68,.029,.225,steel,.009)
  for(let r=0;r<5;r++)for(let j=0;j<15;j++){
   if(!r&&j>4&&j<10)continue
   box((j-7)*.043,.851,.332-r*.043,.038,.015,.036,(j+r)%7?key:black)
  }
  box(0,.851,.332,.205,.015,.036,key)
  add(new T.SphereGeometry(1,20,12).scale(.058,.042,.092),steel,.49,.828,.23)
  box(.49,.868,.201,.012,.014,.027,black,.005)
  shadow(.49,.817,.23,.2,.29)
  for(const [h,y,m] of [[.046,.834,steel],[.031,.837,paper],[.006,.857,steel]] as const)
   box(-.86,y,.244,.303,h,.39,m,.003,i,'Notebook',-.105)
  box(-.765,.865,.26,.012,.01,.37,brass,0,i,'Notebook',-.105)
  shadow(-.86,.809,.25,.56,.53)
  box(0,2.46,-.08,1.84,.094,.19,steel,.018)
  box(0,2.41,-.08,1.79,.012,.157,glow)
  for(const dx of [-.67,.67])box(dx,2.98,-.08,.009,1.03,.009,black)
  const lamp=new T.PointLight(i?0xffdbb0:0xffcd8c,i?3.4:6,3.55)
  lamp.position.set(x,2.33,z+side*.07);scene.add(lamp)
  box(0,1.93,-.825,1.4,.028,.16,wood)
  for(let j=0;j<7;j++)box(-.57+j*.089,2.08,-.818,.08,.27,.136,j%2?black:steel)
 })
 for(const [m,gs] of batches){
  const mesh=new T.Mesh(mergeGeometries(gs),m);scene.add(mesh)
  for(const g of gs)g.dispose()
 }
 scene.add(new T.HemisphereLight(0xe0efff,0x8b7160,1.16))
 const fill=new T.DirectionalLight(0xabcfff,1.15);fill.position.set(3,4,2);scene.add(fill)
 const ray=new T.Raycaster(),position=new V(),target=new V(),aim=new V()
 const state={station:-1,locked:false,tier:-1,reset:0}
 let yaw=0,pitch=0,tx=0,ty=0,drag=false,px=0,py=0,travel=0,frame=0,last=0,reset=0,tier=-1,first=true
 const home=()=>{position.set(.52,1.48,innerWidth<680?1.45:.81);yaw=tx=.16;pitch=ty=-.045;walk.reset()}
 home()
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?68:49;camera.updateProjectionMatrix()
  renderer.setPixelRatio(profile.scale);renderer.setSize(innerWidth,innerHeight,false);dirty=true
 }
 resize();window.addEventListener('resize',resize,options)
 function hit(e:PointerEvent){
  ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
  return ray.intersectObjects(scene.children,false).find(h=>h.object instanceof T.Mesh&&!h.object.material.transparent)
 }
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag=true;px=e.clientX;py=e.clientY;travel=0},options)
 canvas.addEventListener('pointermove',e=>{
  if(!drag){
   const data=hit(e)?.object.userData
   canvas.style.cursor=data?.id>=0?'pointer':'grab'
   canvas.title=data?.id>=0?names[data!.id]+' · '+data!.view:''
   return
  }
  const dx=px-e.clientX,dy=py-e.clientY
  tx+=dx*.004;ty=T.MathUtils.clamp(ty+dy*.004,-1.14,1.1)
  travel+=Math.abs(dx)+Math.abs(dy);px=e.clientX;py=e.clientY
 },options)
 canvas.addEventListener('pointercancel',()=>{drag=false},options)
 canvas.addEventListener('pointerup',e=>{
  drag=false;if(travel>6)return
  const h=hit(e)
  if(h&&h.object.userData.id>=0)open(h.object.userData.id,h.object.userData.view)
  else if(h&&h.point.y<.1)walk.tap(ray.ray)
 },options)
 const previous=new T.Matrix4()
 function tick(now:number){
  frame=requestAnimationFrame(tick)
  if(document.hidden||now-last<(profile.tier===0?32:12))return
  const dt=Math.min(.06,(now-last)/1000);last=now
  if(tier!==state.tier){tier=state.tier;profile.set(tier);resize()}
  if(reset!==state.reset){reset=state.reset;home()}
  const t=isStill()||first?1:1-Math.exp(-dt*9)
  yaw+=(tx-yaw)*t;pitch+=(ty-pitch)*t
  walk.update(position,yaw,dt,state.locked)
  target.copy(position)
  let look=yaw,tilt=pitch
  const near=locations.findIndex(([x,z])=>Math.hypot(position.x-x,position.z-z)<2.05)
  const label=near>=0?names[near]:''
  if(canvas.dataset.near!==label){
   canvas.dataset.near=label
   const hint=canvas.parentElement?.querySelector<HTMLElement>('.labHint')
   if(hint)hint.textContent=label?'Inspect '+label+' · monitor or notebook':''
  }
  if(state.station>=0){
   const [x,z]=locations[state.station],s=state.station===3?-1:1
   target.set(x,1.39,z+s*1.54);look=s<0?Math.PI:0;tilt=camera.aspect<.85?-.49:-.07
   if(camera.aspect>=1.2&&state.station!==0)look-=.215
  }
  camera.position.lerp(target,t)
  if(camera.position.distanceToSquared(target)<1e-9)camera.position.copy(target)
  const q=aim.set(-Math.sin(look)*Math.cos(tilt),Math.sin(tilt),-Math.cos(look)*Math.cos(tilt))
  const dest=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),q,camera.up))
  camera.quaternion.slerp(dest,t)
  if(camera.quaternion.angleTo(dest)<.00001)camera.quaternion.copy(dest)
  camera.updateMatrix()
  if(!dirty&&previous.elements.every((n,i)=>Math.abs(n-camera.matrix.elements[i])<.000002))return
  previous.copy(camera.matrix);dirty=false
  renderer.render(scene,camera)
  if(first){first=false;canvas.dataset.ready='yes';ready()}
  if(profile.sample(now))resize()
 }
 void renderer.compileAsync(scene,camera).then(()=>{if(!controller.signal.aborted)frame=requestAnimationFrame(tick)}).catch(()=>{if(!controller.signal.aborted)fail()})
 return {state,step(distance:number){walk.go(position.clone().add(new V(Math.sin(yaw)*distance,0,Math.cos(yaw)*distance)))},
 dispose(){
  controller.abort();cancelAnimationFrame(frame)
  scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose()}})
  textures.forEach(t=>t.dispose());renderer.dispose()
 }}
}
