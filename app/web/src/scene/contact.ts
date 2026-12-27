import * as T from 'three'
import type { V3 } from '../data/focusPoints'
import { makeHandset } from './handset'

const {degToRad,smoothstep,lerp}=T.MathUtils
const duration=5.06
// Independent take. First let the eyes find the handset, pause on the
// screen, lift in an arc, then lean the head into the receiver.
export function contactRig(root:T.Group,pivot:T.Group) {
  const handset=makeHandset(root)
  const neck=new T.Bone()
  neck.name='CallNeck'
  neck.position.copy(pivot.position)
  pivot.position.set(0,0,0)
  neck.add(pivot)
  root.add(neck)
  const times=[0,.35,.74,1.18,1.7,1.99,2.19,2.46,2.77,3.13,3.45,3.73,4.07,4.32,4.57,4.79,duration]
  const dock:V3=[.49,-2.054,1.61], rest:V3=[-17,12.6,0]
  const ear:V3=[1.09,-.594,.448],listen:V3=[0,70,-20]
  const path:V3[]=[
    dock,dock,dock,dock,dock,dock,[.5,-1.888,1.692],[.701,-1.49,1.791],
    [1.077,-1.168,1.539],[1.307,-.78,.982],[1.18,-.573,.57],
    [1.083,-.562,.441],ear,[1.095,-.597,.45],[1.1,-.617,.47],ear,ear,
  ]
  const turn:V3[]=[
    rest,rest,rest,rest,rest,rest,[-21,16,2],[-19,24,1],[-12,39,-6],
    [-6,55,-14],[-1,66,-20],[1,71,-22],listen,listen,[1,69,-19],listen,listen
  ]
  const head:V3[]=[
    [0,0,0],[0,0,0],[2,1,0],[11,6,1],[14,8,2],[13,9,2],[12,9,3],[8,7,2],
    [4,3,1],[-1,-2,-1],[-2,-4,-4],[0,-4,-7],[1,-4,-6],[-1,-4,-5],
    [2.1,-4,-6],[.1,-4,-6],[-.5,-4,-6]
  ]
  const orientation=([x,y,z]:V3)=>new T.Quaternion().setFromEuler(
    new T.Euler(degToRad(x),degToRad(y),degToRad(z),'YXZ'))
  // Sample smooth Euler channels into quaternion keys to avoid velocity
  // discontinuities in the wrist and neck on close-up replays.
  // Hold the stand through the last grasp key. Ease into the interpolant
  // locally so it cannot pull the device backward before lift-off.
  const samples=Array.from({length:244},(_,i)=>i*duration/243)
  const poses=(name:string,values:V3[])=>{
    const track=new T.VectorKeyframeTrack(name,times,values.flat(),T.InterpolateSmooth)
    const spline=new T.CubicInterpolant(track.times,track.values,3)
    return samples.map(t=>{
      const key=name.startsWith('CallDevice')?1.99+Math.max(0,t-1.99)*smoothstep(t,1.99,2.13):t
      return Array.from(spline.evaluate(key)) as V3
    })
  }
  const rotations=(name:string,values:V3[])=>new T.QuaternionKeyframeTrack(name,samples,
    poses(name,values).flatMap(f=>orientation(f).toArray()))
  const clip=new T.AnimationClip('ContactAction',duration,[
    new T.VectorKeyframeTrack('CallDevice.position',samples,poses('CallDevice',path).flat()),
    rotations('CallDevice.quaternion',turn),rotations('CallNeck.quaternion',head),
  ])
  return {clip,...handset}
}

// Match the screen position of the eyes as the framing widens on phones.
// The camera tracks the glance down to the device, then racks back to the eyes.
export function frameCall(camera:T.PerspectiveCamera,focus:T.Vector3,t:number,stacked:boolean,mouse:T.Vector2) {
  const check=smoothstep(t,.06,.31)*(1-smoothstep(t,.43,.74))
  const lift=smoothstep(t,.42,.76),push=smoothstep(t,0,1)
  const yaw=lerp(14,33,lift)+2*mouse.x
  const roll=lerp(-3,1.5,push)
  const height=stacked ? Math.max(7.04,3.24/camera.aspect):Math.max(5.13,5.68/camera.aspect)
  const span=height+.84*(1-push)-.32*lift
  const distance=span/(2*Math.tan(degToRad(camera.fov*.5)))
  focus.set(.105+.18*check,-.018-.92*check+.122*lift,.875+.58*check)
  camera.rotation.set(degToRad(1.8*check-mouse.y),degToRad(yaw),degToRad(roll),'YXZ')
  camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(focus)
  camera.translateX(stacked?.06:-span*camera.aspect*.202)
  camera.translateY(-span*(stacked?.166:.067)+.5*check)
}
