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

export function performanceRig(pivot:T.Group, coat:T.Group, eyes:ReturnType<typeof makeEye>[],
  wind:T.Vector3, signal:(frame:number,t:number)=>void, expression:(value:number)=>void) {
  let yaw=0, pitch=0, attention=0, lag=0, bob=0
  const lastShadow=new T.Vector3(1,1,1)
  return (t:number, dt:number, frame:number, pointer:T.Vector2, looking:boolean, call:number)=>{
    const settle=smoothstep(call,.58,.83)
    const check=smoothstep(call,0,.24)*(1-smoothstep(call,.4,.67))
    expression(smoothstep(call,.48,.85)*(.83+.09*sin(t*2.1)))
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
    const nod=weight*(pitch+.012*sin(1.49*t-.75)+.009*sin(.72*t))
    pivot.rotation.set(nod,turn,weight*(.016*sin(.76*t-.36)-yaw*.28),'YXZ')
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
    const lift=exp(-(((t%8.1)-3.45)**2)/.93)*.74+attention*.23+check*.55+.35*settle
    const shut=blinkAt(t)
    for(let i=0;i<eyes.length;i++) eyes[i](i?blinkAt(t,.009):shut,lift,
      dx-turn*.16+.018*check+.01*settle,dy+nod*.103-.023*check)

    signal(frame,t)

    // Refresh only after a meaningful pose change. Blinks do not cast shadows.
    const dirty=Math.abs(lastShadow.x-turn)+Math.abs(lastShadow.y-nod)+Math.abs(lastShadow.z-rise)>.019
    if(dirty) lastShadow.set(turn,nod,rise)
    return dirty
  }
}
