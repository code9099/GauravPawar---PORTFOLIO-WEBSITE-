import type {Pose as Mood} from './director'
import * as T from 'three'
import type { makeEye } from './eyes'

const { smoothstep, clamp, damp } = T.MathUtils
const { sin, exp } = Math
// Stable irregular onset times. Indexed windows let frozen poses sample in any order.
const random=(n:number)=>fraction(Math.sin(n*12.9898+.81)*43758.5453)
function fraction(n:number){return n-Math.floor(n)}
export function blinkAt(seconds:number,offset=0) {
  const window=Math.floor(seconds/5)
  const phase=seconds-window*5-offset
  const start=window===0?2.47:.54+random(window)*3.35
  const lid=(t:number)=>smoothstep(t,0,.088)*(1-smoothstep(t,.127,.298))
  const elapsed=phase-start
  return Math.max(lid(elapsed),random(window+37)<.21?lid((elapsed-.39)*1.28):0)
}

type Expression={brow:number; tilt:number; smile:number; lean:number}
const poses:Record<Mood,Expression>={
  Knowing:{brow:.57,tilt:-.084,smile:.94,lean:-.022},
  Thinking:{brow:-.46,tilt:.117,smile:.071,lean:.037},
  Idle:{brow:.08,tilt:0,smile:.16,lean:0},
  Curious:{brow:.62,tilt:.039,smile:.31,lean:-.017},
  Focused:{brow:-.13,tilt:-.013,smile:.08,lean:.017},
  Surprised:{brow:1.22,tilt:.04,smile:.52,lean:-.038},
  Working:{brow:.22,tilt:-.028,smile:.37,lean:.021},
  AnsweringPhone:{brow:.44,tilt:0,smile:.05,lean:.01},
  ContactIdle:{brow:.37,tilt:-.008,smile:.95,lean:0},
}

export function performanceRig(pivot:T.Group, coat:T.Group, eyes:ReturnType<typeof makeEye>[],
  glasses:T.Group, wind:T.Vector3, signal:(frame:number,t:number)=>void, expression:(value:number,wink:number,thought:number,alert:number)=>void) {
  const face={...poses.Idle}
  let thought=0,alert=0,greeting=0,yaw=0, pitch=0, attention=0, lastTurn=0, lastNod=0, velocityX=0, velocityY=0
  const lastShadow=new T.Vector3(1,1,1)
  return (t:number, dt:number, frame:number, pointer:T.Vector2, looking:boolean, call:number,mood:Mood,wink:number,salute:number)=>{
    const target=poses[mood]
    face.brow=damp(face.brow,target.brow,9,dt)
    face.tilt=damp(face.tilt,target.tilt,5.1,dt)
    face.smile=damp(face.smile,target.smile,6.3,dt)
    face.lean=damp(face.lean,target.lean,5.6,dt)
    const squint=smoothstep(wink,.08,.216)*(1-smoothstep(wink,.34,.62))
    // A slight nod lets the frames settle on the bridge in the close-up.
    const nudge=smoothstep(frame,26,42)*(1-smoothstep(frame,43,55))
    glasses.position.y=.023*nudge
    glasses.rotation.x=-.018*nudge
    glasses.rotation.z=.007*nudge
    const settle=smoothstep(call,.58,.83)
    const recognition=smoothstep(call,.75,.83)*(1-smoothstep(call,.86,.95))
    thought=damp(thought,mood==='Thinking'?1:mood==='Focused'?.38:0,6,dt)
    alert=damp(alert,mood==='Surprised'?1:recognition*.5,10,dt)
    greeting=damp(greeting,salute,12,dt)
    expression(clamp(face.smile+.2*squint+.105*greeting+.029*sin(t*1.61),0,1),squint,thought,alert)
    // A softer performance for macro shots keeps the eye in the focal plane.
    const wide=1-smoothstep(frame,0,43)+smoothstep(frame,151,201)
    const weight=(.42+.58*wide)*(1-.7*settle)
    const breath=sin(t*1.49+.21*sin(.69*t))*.82+.18*sin(2.98*t-.65)
    const rise=.021*breath
    coat.position.y=rise
    coat.scale.set(1+.005*breath,1,1+.008*breath)
    const shift=.018*weight*sin(.64*t)
    const reach=smoothstep(call,.13,.33)*(1-smoothstep(call,.47,.76))
    const shoulder=.027*reach+.017*settle
    coat.rotation.z=.004*sin(.94*t)+shoulder*.61
    coat.rotation.y=shift-.044*reach+.012*settle
    coat.position.x=shift+.018*reach
    coat.position.y+=shoulder
    attention=damp(attention,looking?1:0,3.8,dt)
    yaw=damp(yaw,pointer.x*.071,3.7,dt)
    pitch=damp(pitch,-pointer.y*.039,3.35,dt)
    const turn=weight*(yaw+.022*sin(t*.84)+.014*sin(.43*t+.28))
    const nod=weight*(pitch+.075*salute+face.lean+.006*sin(.52*t)*sin(t*1.18)+.043*nudge+.012*sin(1.49*t-.75)+.009*sin(.72*t))
    pivot.rotation.set(nod,turn,weight*(face.tilt+.016*sin(.76*t-.36)-yaw*.28),'YXZ')
    pivot.position.x=shift*.77+.016*reach
    pivot.position.y=rise*.53+shoulder*.76

    // Damped tip inertia. Substeps bound stiffness on 20 Hz mobile idle.
    const h=dt/4
    const rotation=turn+call*.068
    const lean=nod+.21*smoothstep(call,.08,.29)*(1-smoothstep(call,.39,.68))
    // A settling step holds a pose instead of simulating one. Hair hangs at rest.
    const held=dt>1
    if(held)velocityX=velocityY=wind.y=wind.z=0
    else {
      velocityX-=clamp((rotation-lastTurn)/dt,-2,2)*.27
      velocityY+=clamp((lean-lastNod)/dt,-2,2)*.17
    }
    lastTurn=rotation;lastNod=lean
    for(let i=0;!held&&i<4;i++){
      velocityX+=(-207*wind.y-18*velocityX)*h
      velocityY+=(-235*wind.z-21*velocityY)*h
      wind.y=clamp(wind.y+velocityX*h,-.066,.066)
      wind.z=clamp(wind.z+velocityY*h,-.043,.043)
    }
    wind.x=t

    // Short fixation changes are shared by the eyes. The head follows later.
    const fixation=t/1.72+.19*sin(.97*t)
    const step=Math.floor(fixation), blend=smoothstep(fixation-step,0,.068)
    const rest=(1-.78*attention)*(1-.86*smoothstep(call,.02,.17))
    const dx=T.MathUtils.lerp(sin(step*4.69),sin((step+1)*4.69),blend)*.011*rest
    const dy=T.MathUtils.lerp(sin(step*2.31),sin((step+1)*2.31),blend)*.005*rest
    const lift=exp(-((sin(t*.451+.4*sin(.18*t))-.94)**2)/.03)*.16+face.brow+.17*greeting-.28*squint+.79*recognition
    // Blink on the change of fixation, well after the fingers have closed.
    const refocus=smoothstep(call,.54,.56)*(1-smoothstep(call,.568,.604))
    const shut=wink<.69?0:Math.max(refocus,blinkAt(t))
    for(let i=0;i<eyes.length;i++) eyes[i](i?wink<.69?squint:Math.max(refocus,blinkAt(t,.011)):shut,lift+(i?1:-1)*(.14*thought+.08*greeting),
      dx-.026*thought-turn*.16+.007*settle,dy+nod*.103+.009*thought)

    signal(frame,t)

    // Refresh only after a meaningful pose change. Blinks do not cast shadows.
    const dirty=Math.abs(lastShadow.x-turn)+Math.abs(lastShadow.y-nod)+Math.abs(lastShadow.z-rise)>.019
    if(dirty) lastShadow.set(turn,nod,rise)
    return dirty
  }
}
