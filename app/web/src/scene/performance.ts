import * as T from 'three'
import type { makeEye } from './eyes'

const { smoothstep, clamp, damp } = T.MathUtils
const { sin, exp } = Math
const events = [
  [2.47,1], [6.95,.87], [7.36,.75], [12.87,1.05], [16.12,.89],
  [21.63,1], [24.08,.85], [28.21,.97], [32.84,1.1], [39.1,.92],
]

// Short downstroke, contact, then a longer release. A second blink can
// follow the first. The two lids start a few milliseconds apart.
export function blinkAt(seconds:number,offset=0) {
  const t=seconds%42.6-offset
  for(const [start,duration] of events) {
    const elapsed=(t-start)/duration
    if(elapsed<0) break
    if(elapsed<.304) return smoothstep(elapsed,0,.091)*(1-smoothstep(elapsed,.133,.304))
  }
  return 0
}

export type Mood='Idle'|'Curious'|'Focused'|'Surprised'|'Working'|'AnsweringPhone'|'ContactIdle'
type Expression={brow:number; tilt:number; smile:number; lean:number}
const poses:Record<Mood,Expression>={
  Idle:{brow:.08,tilt:0,smile:.16,lean:0},
  Curious:{brow:.62,tilt:.039,smile:.31,lean:-.017},
  Focused:{brow:-.13,tilt:-.013,smile:.08,lean:.017},
  Surprised:{brow:1.22,tilt:.04,smile:.52,lean:-.038},
  Working:{brow:.22,tilt:-.028,smile:.37,lean:.021},
  AnsweringPhone:{brow:.44,tilt:0,smile:.05,lean:.01},
  ContactIdle:{brow:.37,tilt:-.008,smile:.95,lean:0},
}

// A single writer for each channel. Contact owns the neck parent and
// takes priority over hover and the short wink. The lids can still blink.
export function moodFor(frame:number,contact:boolean,call:number,wink:number,looking:boolean):Mood {
  if(contact) return call<.16?'Surprised':call<.8?'AnsweringPhone':'ContactIdle'
  if(frame>168) return 'Working'
  if(frame>19) return 'Focused'
  if(wink<.62) return 'Surprised'
  return looking?'Curious':'Idle'
}

export function performanceRig(pivot:T.Group, coat:T.Group, eyes:ReturnType<typeof makeEye>[],
  glasses:T.Group, wind:T.Vector3, signal:(frame:number,t:number)=>void, expression:(value:number,wink:number)=>void) {
  const face={...poses.Idle}
  let yaw=0, pitch=0, attention=0, lag=0, bob=0
  const lastShadow=new T.Vector3(1,1,1)
  return (t:number, dt:number, frame:number, pointer:T.Vector2, looking:boolean, call:number,mood:Mood,wink:number)=>{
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
    const check=smoothstep(call,.01,.16)*(1-smoothstep(call,.47,.735))
    expression(clamp(face.smile+.25*squint+.048*sin(t*1.61),0,1),squint)
    // A softer performance for macro shots keeps the eye in the focal plane.
    const wide=1-smoothstep(frame,0,43)+smoothstep(frame,151,201)
    const weight=(.42+.58*wide)*(1-.7*settle)
    const breath=sin(t*1.49+.21*sin(.69*t))*.82+.18*sin(2.98*t-.65)
    const rise=.021*breath
    coat.position.y=rise
    coat.scale.set(1+.005*breath,1,1+.008*breath)
    coat.rotation.z=.003*sin(.94*t)
    attention=damp(attention,looking?1:0,3.8,dt)
    yaw=damp(yaw,pointer.x*.071,3.7,dt)
    pitch=damp(pitch,-pointer.y*.039,3.35,dt)
    const turn=weight*(yaw+.022*sin(t*.84)+.014*sin(.43*t+.28))
    const nod=weight*(pitch+face.lean+.006*sin(.52*t)*sin(t*1.18)+.043*nudge+.012*sin(1.49*t-.75)+.009*sin(.72*t))
    pivot.rotation.set(nod,turn,weight*(face.tilt+.016*sin(.76*t-.36)-yaw*.28),'YXZ')
    pivot.position.y=rise*.51

    lag=damp(lag,turn,3.1,dt)
    bob=damp(bob,nod,3.8,dt)
    wind.set(t,clamp(1.65*(lag-turn),-.075,.075),clamp((nod-bob)*1.2,-.031,.031))

    // Short fixation changes are shared by the eyes. The head follows later.
    const fixation=t/1.94+.19*sin(.97*t)
    const step=Math.floor(fixation), blend=smoothstep(fixation-step,0,.068)
    const rest=1-.78*attention
    const dx=T.MathUtils.lerp(sin(step*4.69),sin((step+1)*4.69),blend)*.011*rest
    const dy=T.MathUtils.lerp(sin(step*2.31),sin((step+1)*2.31),blend)*.005*rest
    const lift=exp(-((sin(t*.451+.4*sin(.18*t))-.94)**2)/.03)*.49+face.brow-.28*squint
    const shut=blinkAt(t)
    for(let i=0;i<eyes.length;i++) eyes[i](i?Math.max(squint,blinkAt(t,.009)):shut,lift,
      dx-turn*.16+.022*check+.007*settle,dy+nod*.103-.037*check)

    signal(frame,t)

    // Refresh only after a meaningful pose change. Blinks do not cast shadows.
    const dirty=Math.abs(lastShadow.x-turn)+Math.abs(lastShadow.y-nod)+Math.abs(lastShadow.z-rise)>.019
    if(dirty) lastShadow.set(turn,nod,rise)
    return dirty
  }
}
