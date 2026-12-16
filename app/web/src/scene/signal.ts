import * as T from 'three'
import {FRAMES_PER_NODE} from '../data/focusPoints'

// A short length of basting thread leads the eye down to the GP.
// The line lives in world space and rewinds with the camera.
export function threadTrace(root:T.Group,head:T.Group,patch:T.Mesh) {
  const count=64
  const positions=new T.BufferAttribute(new Float32Array(count*3),3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',positions)
  const material=new T.LineDashedMaterial({
    color:'#f0e6d2',transparent:true,dashSize:.034,gapSize:.012,depthWrite:false
  })
  const thread=new T.Line(geometry,material)
  thread.frustumCulled=false
  const distance=new T.BufferAttribute(new Float32Array(count),1)
  geometry.setAttribute('lineDistance',distance)
  root.add(thread)
  const a=new T.Vector3(),b=new T.Vector3(),previous=new T.Vector3(),p=new T.Vector3()
  const {smoothstep}=T.MathUtils
  return (frame:number)=>{
    const t=frame/FRAMES_PER_NODE-1
    thread.visible=t>0 && t<1
    if(!thread.visible) return
    head.localToWorld(a.set(.707,.074,.924))
    patch.localToWorld(b.set(-.09,.04,.006))
    material.opacity=.88*smoothstep(t,0,.13)*(1-smoothstep(t,.85,1))
    const front=smoothstep(t,0,.91)
    const start=smoothstep(t,.29,1)
    let length=0
    for(let i=0;i<count;i++){
      const u=T.MathUtils.lerp(start,front,i/(count-1))
      const bend=Math.sin(u*Math.PI)
      p.lerpVectors(a,b,u)
      p.x+=bend*(.45+.16*Math.cos(u*7))
      p.z+=bend*.22
      if(i) length+=p.distanceTo(previous)
      positions.setXYZ(i,p.x,p.y,p.z)
      distance.setX(i,length)
      previous.copy(p)
    }
    positions.needsUpdate=distance.needsUpdate=true
  }
}
