import * as T from 'three'
import type { V3 } from '../data/focusPoints'
import { makeHandset } from './handset'

const {degToRad,smoothstep,lerp}=T.MathUtils
const duration=2.05
// Independent take. First let the eyes find the handset, pause on the
// screen, lift in an arc, then lean the head into the receiver.
export function contactRig(root:T.Group,pivot:T.Group) {
  const update=makeHandset(root)
  const neck=new T.Bone()
  neck.name='CallNeck'
  neck.position.copy(pivot.position)
  pivot.position.set(0,0,0)
  neck.add(pivot)
  root.add(neck)
  const times=[0,.20,.48,.70,.82,1.05,1.27,1.46,1.65,1.83,duration]
  const path:V3[]=[
    [.54,-4.65,1.14],[.57,-3.68,1.22],[.58,-2.02,1.75],[.58,-1.65,1.79],
    [.64,-1.6,1.76],[1.12,-1.21,1.48],[1.298,-.741,.953],[1.078,-.556,.509],
    [1.031,-.582,.425],[1.034,-.601,.429],[1.037,-.59,.428],
  ]
  const turn:V3[]=[
    [-29,3,9],[-24,6,9],[-26,15,6],[-23,18,4],[-21,21,2],[-13,38,-5],
    [-5,58,-16],[-1,70,-22],[0,70,-20],[0,70,-20],[0,70,-20],
  ]
  const head:V3[]=[
    [0,0,0],[2,2,1],[9,7,3],[11,9,2],[10,8,2],[5,3,1],
    [-1,-2,0],[-2,-4,-4],[0,-4,-7],[1,-4,-6],[-.5,-4,-6],
  ]
  const orientation=([x,y,z]:V3)=>new T.Quaternion().setFromEuler(
    new T.Euler(degToRad(x),degToRad(y),degToRad(z),'YXZ'))
  // Sample smooth Euler channels into quaternion keys to avoid velocity
  // discontinuities in the wrist and neck on close-up replays.
  const rotations=(name:string,values:V3[])=>{
    const track=new T.VectorKeyframeTrack(name,times,values.flat(),T.InterpolateSmooth)
    const spline=new T.CubicInterpolant(track.times,track.values,3)
    const samples=Array.from({length:83},(_,i)=>i*duration/82)
    const frames=samples.map(t=>Array.from(spline.evaluate(t)) as V3)
    return new T.QuaternionKeyframeTrack(name,samples,frames.flatMap(f=>orientation(f).toArray()))
  }
  const clip=new T.AnimationClip('ContactAction',duration,[
    new T.VectorKeyframeTrack('CallGrip.position',times,path.flat(),T.InterpolateSmooth),
    rotations('CallGrip.quaternion',turn),rotations('CallNeck.quaternion',head),
  ])
  return {clip,update}
}

// Match the screen position of the eyes as the framing widens on phones.
// The camera tracks the glance down to the device, then racks back to the eyes.
export function frameCall(camera:T.PerspectiveCamera,focus:T.Vector3,t:number,stacked:boolean,mouse:T.Vector2) {
  const check=smoothstep(t,0,.32)*(1-smoothstep(t,.39,.71))
  const lift=smoothstep(t,.29,.84),push=smoothstep(t,0,1)
  const yaw=lerp(13,31,lift)+2*mouse.x
  const roll=lerp(-3,1.5,push)
  const height=stacked ? Math.max(7.04,3.24/camera.aspect):Math.max(5.13,5.68/camera.aspect)
  const span=height+.78*(1-push)
  const distance=span/(2*Math.tan(degToRad(camera.fov*.5)))
  focus.set(.105+.18*check,-.018-.86*check,.875+.64*check)
  camera.rotation.set(degToRad(1.8*check-mouse.y),degToRad(yaw),degToRad(roll),'YXZ')
  camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(focus)
  camera.translateX(stacked?.06:-span*camera.aspect*.202)
  camera.translateY(-span*(stacked?.185:.082)+.5*check)
}
