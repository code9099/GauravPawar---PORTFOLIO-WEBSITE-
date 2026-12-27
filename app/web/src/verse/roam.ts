import {MathUtils,Vector3,Plane,Ray} from 'three'

export function roam(library:boolean,signal:AbortSignal,workshop=false){
 const keys=new Set<string>()
 const position=new Vector3(),speed=new Vector3()
 const floor=new Plane(new Vector3(0,1,0),-.03)
 let goal:Vector3|null=null,started=false
 // axis aligned footprints with clearance for a standing visitor
 const bounds=workshop?[[-4,4,-3,-1.23],[-4,4,2.83,5],[-4,-3.28,-1.2,2.8],[3.28,4,-1.2,2.8]]:library?[
  [-1.36,1.36,-.8,.8],[-2.15,-.76,-1.79,-.4],[1.78,2.8,-2.65,-1.36],
  [-3.55,-2.05,1.82,3.53],[2.05,3.55,1.82,3.53]
 ]:[
  [-1.19,1.19,-1.73,.83],[-3.7,-1.41,-1.77,.43],
  [.06,3.85,-2.8,-1.39],[-3.55,-2.05,1.82,3.53],[2.05,3.55,1.82,3.53]
 ]
 function clear(x:number,z:number){
  return x>-3.65&&x<(library?3.13:3.65)&&z>(library?-2.08:-2.53)&&z<4.07&&!bounds.some(([l,r,b,f])=>x>l&&x<r&&z>b&&z<f)
 }
 function stop(){keys.clear();speed.setScalar(0);goal=null}
 window.addEventListener('blur',stop,{signal})
 window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.metaKey||e.ctrlKey)return
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code)){
   keys.add(e.code);goal=null;e.preventDefault()
  }
 },{signal})
 window.addEventListener('keyup',e=>keys.delete(e.code),{signal})
 const down=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
 return {
  go(p:Vector3){goal=p},reset(){stop();started=false},
  tap(ray:Ray){goal=ray.intersectPlane(floor,new Vector3());if(goal)goal.y=1.59},
  update(p:Vector3,yaw:number,dt:number,locked:boolean){
   if(locked)stop()
   if(!started){
    if(!keys.size&&!goal)return false
    position.copy(p);started=true
   }
   const dir=new Vector3(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),0,down('KeyS','ArrowDown')-down('KeyW','ArrowUp')).clampLength(0,1).applyAxisAngle(new Vector3(0,1,0),yaw)
   if(goal){
    dir.subVectors(goal,position);dir.y=0
    if(dir.length()<.12){goal=null;dir.setScalar(0)}
    else dir.setLength(Math.min(1,dir.length()*3))
   }
   const response=dir.lengthSq()?8:15
   speed.lerp(dir.multiplyScalar(1.55),1-Math.exp(-dt*response))
   const {x,z}=position
   if(clear(x+speed.x*dt,z))position.x+=speed.x*dt
   if(clear(position.x,z+speed.z*dt))position.z+=speed.z*dt
   if(position.x===x&&position.z===z)goal=null
   position.y=MathUtils.damp(position.y,1.59,6,dt)
   p.copy(position)
   return true
  }
 }
}
