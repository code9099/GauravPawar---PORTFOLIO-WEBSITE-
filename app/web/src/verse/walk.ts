import {quality,stream} from './stream'
import {isStill} from '../store'
import * as T from 'three'
import {build,exhibits as prints,prints as photos,tables} from './exhibition'

const V=T.Vector3
const obstacles=tables.map(z=>new V(0,1.6,z))
const clamp=T.MathUtils.clamp
function constrain(p:T.Vector3){
 p.x=clamp(p.x,-3.57,3.57)
 p.z=clamp(p.z,-9.55,9.55)
 for(const o of obstacles)if(p.distanceTo(o)<1.12)
  p.copy(p.equals(o)?new V(1.12,0,0):p.sub(o).setLength(1.12)).add(o)
 return p
}
// Visibility graph around both pedestals. Every segment clears the cloth.
function route(a:T.Vector3,b:T.Vector3){
 const nodes=[a,b,...obstacles.flatMap(o=>Array.from({length:12},(_,i)=>o.clone().add(new V(Math.sin(i*Math.PI/6)*1.32,0,Math.cos(i*Math.PI/6)*1.32))))]
 const cost=nodes.map((_,i)=>i?Infinity:0),prev=[-1],seen=new Set<number>()
 while(true){
  let i=-1
  cost.forEach((d,k)=>{if(!seen.has(k)&&d<(cost[i]??Infinity))i=k})
  if(i<0)throw Error('Gallery route unavailable')
  if(i===1)break
  seen.add(i)
  nodes.forEach((p,k)=>{
   const d=cost[i]+nodes[i].distanceTo(p)
   if(d>=cost[k])return
   const line=new T.Line3(nodes[i],p)
   if(obstacles.some(o=>line.closestPointToPoint(o,true,new V()).distanceTo(o)<1.108))return
   cost[k]=d;prev[k]=i
  })
 }
 const path:T.Vector3[]=[]
 for(let i=1;i>=0;i=prev[i])path.unshift(nodes[i])
 const result=new T.CurvePath<T.Vector3>()
 path.slice(1).forEach((p,i)=>result.add(new T.LineCurve3(path[i],p)))
 return result
}
export function walk(canvas:HTMLCanvasElement,select:(i:number)=>void,hint:(i:number)=>void,fail:()=>void,progress:(n:number)=>void){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.035,60)
 camera.rotation.order='YXZ'
 camera.position.set(0,1.6,9.45)
 let dirty=true,active=false,locked=false,selected=-1,over=-1,disposed=false
 const refresh=()=>{dirty=true}
 const {targets:frames,trophy}=build(scene,refresh,n=>{if(!disposed)progress(n)})
 const assets=stream(frames.slice(0,photos.length),refresh)
 const profile=quality(renderer)
 scene.fog=new T.FogExp2(0x241e19,.012)
 const fingers=new Map<number,T.Vector2>()
 let zoom=1
 function magnify(factor:number){
  zoom=clamp(zoom*factor,.85,selected>=photos.length?1.55:3.5)
  camera.zoom=zoom;camera.updateProjectionMatrix();refresh()
 }
 function clearView(){
  camera.clearViewOffset()
  fingers.clear();trophy.rotation.y=0;zoom=1;magnify(1)
 }
 function gap(){
  const [a,b]=Array.from(fingers.values())
  return a&&b?a.distanceTo(b):0
 }
 const events=new AbortController()
 const opts={signal:events.signal}
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const floor=new T.Plane(new V(0,1,0),0)
 let yaw=0,pitch=0,scroll=0,drag=false,moved=0,startX=0,startY=0
 const keys=new Set<string>(),velocity=new V()
 let destination:T.Vector3|null=null
 let transition:((dt:number)=>void)|null=null
 let origin={p:camera.position.clone(),y:0,x:0}
 function reset(){
  keys.clear();velocity.setScalar(0);scroll=0;destination=null;drag=false
 }
 function move(p:T.Vector3,y:number,x:number,done:()=>void){
  clearView();reset();locked=true
  const path=route(camera.position.clone(),p)
  const length=path.getLength(),duration=isStill()?0:Math.max(.86,length/5.5)
  const initial=yaw,tilt=pitch,delta=Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw))
  let elapsed=0
  transition=dt=>{
   elapsed+=dt
   const t=duration?Math.min(1,elapsed/duration):1,s=t*t*(3-2*t)
   camera.position.copy(length?path.getPoint(s):p)
   yaw=initial+s*delta;pitch=tilt+s*(x-tilt)
   if(t===1){transition=null;done()}
   dirty=true
  }
 }
 function inspect(i:number){
  if(!locked)origin={p:camera.position.clone(),y:yaw,x:pitch}
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  select(-1);selected=i
  const f=prints[i]
  const table=i>=photos.length
  const distance=table?(camera.aspect<.8?2.16:2.06):Math.min(3.05,Math.max(2.28,(f.w+.52)/(1.65*camera.aspect)))
  move(f.center.clone().addScaledVector(f.normal,distance).setY(1.6),f.yaw,table?(i===photos.length?-.12:-.29):camera.aspect<.8?-.07:-.13,()=>{resize();select(i)})
 }
 function close(){
  if(!locked)return
  selected=-1;select(-1)
  move(origin.p,origin.y,origin.x,()=>{locked=false;resize();canvas.focus();center()})
 }
 function free(){
  clearView();transition=null;locked=false;selected=-1;select(-1);reset();resize();canvas.focus();center()
 }
 function aim(){
  ray.setFromCamera(pointer,camera)
  const hit=ray.intersectObjects(frames,false)[0]
  return hit?Number(hit.object.userData.index):-1
 }
 function center(){pointer.set(0,0);dirty=true}
 function point(e:PointerEvent){
  if(document.pointerLockElement===canvas)center()
  else pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  dirty=true
 }
 canvas.addEventListener('pointerdown',e=>{
  if(locked&&selected>=0&&!transition){
   canvas.setPointerCapture(e.pointerId)
   fingers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY));return
  }
  if(!active||locked||drag)return
  canvas.focus();drag=true;moved=0;startX=e.clientX;startY=e.clientY
  if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
 },opts)
 canvas.addEventListener('pointermove',e=>{
  const finger=fingers.get(e.pointerId)
  if(finger){
   const before=gap(),dx=e.clientX-finger.x
   finger.set(e.clientX,e.clientY)
   if(before>1)magnify(gap()/before)
   else if(selected===photos.length){trophy.rotation.y+=dx*.012;refresh()}
   return
  }
  if(!active||locked)return
  if(!drag&&document.pointerLockElement!==canvas){if(e.pointerType!=='touch')point(e);return}
  const dx=document.pointerLockElement?e.movementX:e.clientX-startX,dy=document.pointerLockElement?e.movementY:e.clientY-startY
  startX=e.clientX;startY=e.clientY;moved+=Math.abs(dx)+Math.abs(dy)
  yaw-=dx*.0036;pitch=clamp(pitch-dy*.0036,-1.15,1.15);center()
 },opts)
 canvas.addEventListener('pointercancel',()=>{fingers.clear();reset()},opts)
 canvas.addEventListener('pointerup',e=>{
  fingers.delete(e.pointerId)
  if(!drag||locked)return
  drag=false
  if(moved>6)return
  point(e)
  const i=aim()
  if(i>=0){inspect(i);return}
  const target=ray.ray.intersectPlane(floor,new V())
  if(target){
   target.y=1.6
   const path=route(camera.position.clone(),constrain(target))
   steps=path.curves.map(c=>c.getPoint(1));destination=steps.shift()??null
  }
 },opts)
 let steps:T.Vector3[]=[]
 canvas.addEventListener('wheel',e=>{
  if(locked&&selected>=0&&!transition){e.preventDefault();magnify(Math.exp(-e.deltaY*.001));return}
  if(!active||locked)return
  e.preventDefault();destination=null;scroll=clamp(scroll+e.deltaY*(e.deltaMode? .2:.006),-2,2);center()
 },{...opts,passive:false})
 window.addEventListener('keydown',e=>{
  if(!active||document.querySelector('.exhibit dialog[open]'))return
  if(e.key==='Escape'){if(!history.state?.gallery)close();return}
  if(locked){
   if(['+','=','-'].includes(e.key)&&!e.ctrlKey&&!e.metaKey)magnify(e.key==='-'?.9:1.1)
   if(selected===photos.length&&['a','d'].includes(e.key)){trophy.rotation.y+=e.key==='a'?-.18:.18;refresh()}
   return
  }
  if(e.code==='KeyE'){center();const target=over>=0?over:aim();if(target>=0)inspect(target);return}
  if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
   e.preventDefault();keys.add(e.code);destination=null;center()
  }
 },opts)
 window.addEventListener('keyup',e=>keys.delete(e.code),opts)
 window.addEventListener('blur',reset,opts)
 let recovery=0
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();reset();recovery=window.setTimeout(fail,5000)},opts)
 canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(recovery);refresh()},opts)
 document.addEventListener('visibilitychange',()=>{reset();refresh()},opts)
 function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=innerHeight<510?76:camera.aspect<.8?82:camera.aspect>2?70:65
  camera.clearViewOffset()
  if(locked&&innerHeight<510&&camera.aspect>1.25)
   camera.setViewOffset(innerWidth,innerHeight,innerWidth*.18,0,innerWidth,innerHeight)
  camera.updateProjectionMatrix()
  canvas.dataset.quality=String(profile.tier);renderer.setPixelRatio(profile.scale);renderer.setSize(innerWidth,innerHeight,false);dirty=true
 }
 resize();window.addEventListener('resize',resize,opts)
 const down=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
 let last=performance.now(),id=0
 function tick(now:number){
  if(disposed)return
  id=requestAnimationFrame(tick)
  const dt=clamp((now-last)/1000,0,.06)
  last=now
  if(transition)transition(dt)
  else if(active&&!locked&&(destination||keys.size||velocity.lengthSq()>.0001||scroll)){
   if(destination&&destination.distanceTo(camera.position)<.085)destination=steps.shift()??null
   const direction=destination?destination.clone().sub(camera.position).normalize():
    new V(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),0,down('KeyS','ArrowDown')-down('KeyW','ArrowUp')-clamp(scroll,-1,1)).clampLength(0,1).applyAxisAngle(new V(0,1,0),yaw)
   scroll=Math.sign(scroll)*Math.max(0,Math.abs(scroll)-dt*2)
   velocity.lerp(direction.multiplyScalar(1.8),1-Math.exp(-dt*12))
   constrain(camera.position.addScaledVector(velocity,dt))
   dirty=true
  }
  if(!dirty||document.hidden)return
  dirty=false
  camera.rotation.set(pitch,yaw,0,'YXZ')
  assets.update(camera,profile.tier,profile.filtering,selected)
  renderer.render(scene,camera)
  canvas.dataset.ready='true'
  if(active&&!locked){
   const i=aim()
   if(i!==over){over=i;hint(i);canvas.style.cursor=i>=0?'pointer':'grab'}
  }else if(over!==-1){over=-1;hint(-1)}
  if(profile.sample(now))resize()
 }
 tick(last)
 return {
  enter(){active=true;canvas.focus();center()},
  inspect,close,free,reset,
  quality(n:number){profile.set(n);resize()},
  leave(){free();active=false;move(new V(0,1.6,9.45),0,0,()=>{locked=false})},
  step(delta:number){inspect((selected+delta+prints.length)%prints.length)},
  dispose(){
   disposed=true;clearTimeout(recovery);assets.dispose();events.abort();cancelAnimationFrame(id)
   scene.traverse(obj=>{if(obj instanceof T.Mesh){
    obj.geometry.dispose()
    for(const t of Object.values(obj.material))if(t instanceof T.Texture)t.dispose()
    obj.material.dispose()
   }})
   renderer.dispose()
  }
 }
}
