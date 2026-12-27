import {qualityWindow} from './quality'
import { useStore } from '../store'
import { usePlayer } from '../music/player'
import { tracing } from './proofLayer'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, DepthOfField, SMAA } from '@react-three/postprocessing'
import type { DepthOfFieldEffect, EffectComposer as ComposerImpl } from 'postprocessing'
import * as T from 'three'
import Env from './Env'
import { director } from './director'
import type {Shoot} from '../ui/proof'
import { blinkAt } from './performance'
import { frameCall } from './contact'
import { FastLens } from './FastLens'
import { painted } from '../paint'
import { opening, wake } from './wake'
import { warmUp } from './warm'
import { createRig, release, type Rig } from './rig'
import { FPS, FRAMES_PER_NODE, frameAt, measureStops, resumeFrames, worksEntry } from '../data/focusPoints'

const { clamp, lerp, smoothstep, degToRad } = T.MathUtils
// Pin the performance clock for repeatable development stills and blink tests.
const pose = import.meta.env.DEV ? new URLSearchParams(location.search).get('pose') : null
const take=import.meta.env.DEV ? new URLSearchParams(location.search).get('call') : null
const quality = {
  full: { dpr: 1.5, height: 480, min: .75 },
  compact: { dpr: 1.25, height: 320, min: .75 },
}
// Seconds on the performance clock with open eyes and a level head. Reduced
// motion holds this pose in the live scene, so proportions, lighting, hair and
// camera are the same renderer output as the animated portrait.
const REST = 3.24

function Stage({rig, fail, still, ready, warm}: {rig: Rig; fail: () => void; still: boolean; ready: boolean; warm: () => void}) {
  const graphics = useStore(s => s.graphics)
  const { size, invalidate, gl, setDpr } = useThree()
  const compact = size.width <= 820 || matchMedia('(pointer:coarse)').matches
  const stacked = size.width <= size.height
  const preset = useMemo(() => {
    const auto = compact ? quality.compact : quality.full
    return graphics < 0 ? auto : [
      { dpr: .75, height: 320, min: .75 }, { dpr: 1, height: 320, min: .75 },
      { dpr: 1.5, height: 480, min: 1 }, { dpr: 2, height: 720, min: 2 },
    ][graphics]
  },[compact,graphics])
  const dof = useRef<DepthOfFieldEffect>(null)
  const [constrained,setEconomy] = useState(false)
  // Manual choices hold. Only Automatic may trade optics for frame rate.
  const economy = graphics < 0 ? constrained : graphics < 2
  const lens = useMemo(() => new FastLens(),[])
  useEffect(() => () => lens.dispose(),[lens])
  const composer = useRef<ComposerImpl>(null)
  // Nothing draws until every shader is linked, so the page answers clicks meanwhile.
  const scene = useThree(s => s.scene), camera = useThree(s => s.camera)
  useEffect(() => {
    if (ready) { invalidate(); return }
    // A driver that never reports back must not leave the hero empty.
    const timer = setTimeout(warm,5000)
    warmUp(gl,scene,camera,() => composer.current).then(warm,warm)
    return () => clearTimeout(timer)
  },[camera,gl,invalidate,ready,scene,warm])
  const state = useMemo(() => ({
    stops: [] as number[], gallery: Infinity, frame: -1, focus: new T.Vector3(), a: new T.Vector3(),
    b: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), rot: new T.Euler(0,0,0,'YXZ'),
    mouse: new T.Vector2(), pointer: false, eased: new T.Vector2(), sky: new T.Vector4(), printPose:new T.Vector2(),
    navigation:new T.Vector2(),scrollLean:0,tracing:false,attention:new T.Vector2(),project:-1,contact:Infinity, call:0, answering:false, inContact:false,
    gaze:new T.Vector2(), seconds:0, acting:director(), lastInput:-10, hero:null as HTMLElement|null,
    budget:qualityWindow(),dpr: 1, previous: 0,
  }), [])

  useEffect(() => {
    const canvas = gl.domElement
    state.hero=document.getElementById('home')
    const backdrop=document.querySelector<HTMLElement>('.scene-bg')
    state.dpr = Math.min(devicePixelRatio, preset.dpr)
    setDpr(state.dpr)
    const measure = () => {
      state.stops = measureStops()
      const gallery = document.querySelector('.wk-gallery')
      if (gallery) state.gallery = gallery.getBoundingClientRect().top + scrollY
      const footer=document.getElementById('contact')
      if(footer && rig.call) state.contact=footer.getBoundingClientRect().top+scrollY
      invalidate()
    }
    const move = (e: PointerEvent) => {
      if (still || compact || e.pointerType === 'touch' || (scrollY >= state.gallery + innerWidth && !state.inContact)) return
      state.pointer = true
      state.lastInput=state.seconds
      state.mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
      invalidate()
    }
    const reset = () => {
      state.pointer = false
      state.mouse.set(0,0)
      invalidate()
    }
    const orient=(e:Event)=>{
      const item=e.target instanceof Element?e.target.closest('.hero nav a,.hero .doorbell,.keepsake,.directory a'):null
      if(still||!item||scrollY>innerHeight*.25)return
      const r=item.getBoundingClientRect()
      state.navigation.set((r.left+r.right)/innerWidth-1,1-(r.top+r.bottom)/innerHeight)
      state.acting.navigate(item.classList.contains('record'))
      invalidate()
    }
    const scroll = () => {
      // Reveal the crown at the moving gallery edge instead of uncovering
      // a strip of the jacket first. Reset the compositor layer at rest.
      if(backdrop && (state.inContact || scrollY>state.contact-innerHeight)) {
        const y=state.contact-scrollY
        backdrop.style.transform=y>0 && y<innerHeight ? 'translateY('+y+'px)' : ''
      }
      invalidate()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    measure()
    scroll()
    reset()
    // Demand rendering for input. Give the visible animated portrait a
    // lower resting cadence, suspended behind the gallery and case studies.
    const timer = rig.animate && pose===null && !still ? window.setInterval(()=>{
      if (!state.previous && !document.hidden && (scrollY < state.gallery+innerWidth || state.inContact) &&
          !document.querySelector('dialog[open]')) invalidate()
    },1000/(compact ? 20 : 25)) : undefined
    const wink=()=>{
      if(!still && scrollY<innerHeight*.25) {
        state.acting.wink()
        invalidate()
      }
    }
    const poseForPrint=(event:Event)=>{
      state.acting.request((event as CustomEvent<Shoot>).detail)
      invalidate()
    }
    const reveal=()=>{
      state.tracing=document.querySelector('.reveal[aria-pressed=true]')!==null
      invalidate()
    }
    window.addEventListener('portrait-layer',reveal)
    const inspect=(event:Event)=>{
      state.project=(event as CustomEvent<number>).detail
      invalidate()
    }
    // A record starting is worth a glance toward the player.
    const heard=usePlayer.subscribe((now,before)=>{
      if(still||now.status!=='playing'||before.status==='playing'||scrollY>innerHeight*.25)return
      state.navigation.set(.62,-.86)
      state.acting.navigate(true)
      invalidate()
    })
    window.addEventListener('pointerover',orient)
    window.addEventListener('focusin',orient)
    window.addEventListener('project-gaze',inspect)
    window.addEventListener('portrait-print',poseForPrint)
    window.addEventListener('portrait-wink',wink)
    window.addEventListener('scroll',scroll,{passive:true})
    window.addEventListener('resize',measure)
    window.addEventListener('pointermove',move)
    window.addEventListener('blur',reset)
    document.documentElement.addEventListener('pointerleave',reset)
    canvas.addEventListener('webglcontextlost',fail)
    return () => {
      clearInterval(timer)
      heard()
      backdrop?.style.removeProperty('transform')
      state.hero?.style.removeProperty('opacity')
      observer.disconnect()
      tracing.value=0
      window.removeEventListener('portrait-layer',reveal)
      window.removeEventListener('pointerover',orient)
      window.removeEventListener('focusin',orient)
      state.acting.reset()
      window.removeEventListener('project-gaze',inspect)
      window.removeEventListener('portrait-print',poseForPrint)
      window.removeEventListener('portrait-wink',wink)
      window.removeEventListener('scroll',scroll)
      window.removeEventListener('resize',measure)
      window.removeEventListener('pointermove',move)
      window.removeEventListener('blur',reset)
      document.documentElement.removeEventListener('pointerleave',reset)
      canvas.removeEventListener('webglcontextlost',fail)
    }
  },[compact,fail,gl,invalidate,preset,rig,setDpr,state,still])

  // Every pose below is written as an absolute transform from the frame, clock
  // and call position. Entering either mode only has to drop the transient
  // inputs; nothing is added to a previous pose, so switching cannot accumulate.
  useEffect(() => {
    state.acting.reset()
    state.pointer = false
    state.mouse.set(0,0)
    state.eased.set(0,0)
    state.gaze.set(0,0)
    state.scrollLean = 0
    state.project = -1
    state.previous = 0
    state.frame = -1
    if (still) tracing.value = 0
    gl.domElement.dataset.motion = still ? 'reduced' : 'full'
    invalidate()
  },[gl,invalidate,state,still])

  // Measure display delivery during the opening pose. Measuring useFrame's
  // delta here would mistake the intentional 20–25 Hz idle schedule for lag.
  // Load the single-pass lens before the first scroll on a constrained GPU.
  useEffect(()=>{
    if (still || graphics >= 0 || economy || !rig.animate || pose!==null) return
    let request=0, start=0, samples=0
    const probe=(timestamp:number)=>{
      if (!gl.domElement.dataset.ready || document.hidden || opening()) {
        start=0
        samples=0
      } else if (!start) {
        start=timestamp
      } else if (++samples===16 || timestamp-start>540) {
        if (1000*samples/(timestamp-start)<43) {
          gl.domElement.dataset.quality='economy'
          setEconomy(true)
          if (gl.domElement.width*gl.domElement.height>1100000) {
            state.dpr=Math.max(preset.min,state.dpr*.83)
            setDpr(state.dpr)
          }
          invalidate()
        }
        return
      }
      request=requestAnimationFrame(probe)
    }
    request=requestAnimationFrame(probe)
    return ()=>cancelAnimationFrame(request)
  },[economy,gl,graphics,invalidate,preset,rig,setDpr,state,still])

  // Priority two follows the compositor's priority-one draw, before swap.
  useFrame(()=>state.acting.expose(gl.domElement),2)

  // MIT scroll mixer, world-camera copy, focus and gaze adapted for demand rendering.
  useFrame(({ camera }, delta) => {
    if (!(camera instanceof T.PerspectiveCamera)) return
    const s = state
    // A long step lets every damped value arrive in one frame.
    const dt = still ? 10 : clamp(delta, .001, .08)
    s.seconds = pose!==null ? Number(pose) : still ? REST : s.seconds+dt
    const target = still ? 0 : frameAt(scrollY, s.stops, s.gallery, rig.total)
    const gap = target - s.frame
    const tail = smoothstep(s.frame, resumeFrames, worksEntry)
    const returning=target<1 && s.frame>1
    const ease = 1 - Math.exp(-(4.9 + tail * 14 + (returning?4:0)) * dt)
    if (s.frame < 0 || Math.abs(gap) < .035) s.frame = target
    else s.frame += clamp(gap * ease,-dt * (returning?385:245),dt * 245)
    const frame = s.frame
    // A Home key or a fast scrollbar jump can beat the camera back to the
    // hero. Reveal the type only once the head clears the title column.
    if(s.hero) {
      const opacity=String(1-smoothstep(frame,5,18))
      if(s.hero.style.opacity!==opacity) s.hero.style.opacity=opacity
    }
    // Hysteresis keeps a small wheel reversal from interrupting the take.
    // Time is independent of scroll speed, so End and anchor jumps still play it.
    const revealed=clamp(1+(scrollY-s.contact)/innerHeight,0,1)
    const inContact=revealed>0
    const cut=inContact!==s.inContact
    if(cut) {
      s.inContact=inContact
      s.mouse.set(0,0)
      s.pointer=false
      if(inContact) gl.domElement.dataset.call='enter'
      else {delete gl.domElement.dataset.call; delete gl.domElement.dataset.beat; delete gl.domElement.dataset.owner}
    }
    if(revealed>.61) s.answering=true
    if(revealed<.39) s.answering=false
    const previousCall=s.call
    const step=dt/(rig.call?.getClip().duration??2)
    if(still) s.answering=inContact
    s.call=!inContact?0:still?1:take!==null?clamp(Number(take),0,1):
      clamp(s.call+(s.answering?step:-1.5*step),0,1)
    const playing=!still && inContact && take===null && s.call!==Number(s.answering)
    if(inContact) {
      const beat=s.call<.15?'ring':s.call<.31?'reach':s.call<.394?'grip':s.call<.72?'lift':s.call<.83?'listen':'answer'
      if(gl.domElement.dataset.beat!==beat) gl.domElement.dataset.beat=beat
      const status=s.call===1?'hold':s.call===0?'enter':s.answering?'lift':'lower'
      if(gl.domElement.dataset.call!==status) gl.domElement.dataset.call=status
    }
    for (const act of rig.actions) act.time = act===rig.call ? s.call*act.getClip().duration
      : Math.min(frame / FPS, act.getClip().duration)
    rig.mixer.update(0)
    rig.contact?.update(inContact,s.call)
    if(inContact && rig.contact){
      const owner=rig.contact.owner(s.call,!s.answering)
      if(gl.domElement.dataset.owner!==owner)gl.domElement.dataset.owner=owner
    }

    const index = frame / FRAMES_PER_NODE
    const i = Math.min(Math.floor(index),rig.points.length - 2)
    rig.points[i].getWorldPosition(s.a)
    rig.points[i+1].getWorldPosition(s.b)
    s.focus.lerpVectors(s.a,s.b,clamp(index-i,0,1))
    if (rig.original && frame > worksEntry) {
      rig.points[0].getWorldPosition(s.a)
      s.focus.lerp(s.a, (frame-worksEntry) / (rig.total-worksEntry))
    }
    rig.camera.getWorldPosition(camera.position)
    rig.camera.getWorldQuaternion(camera.quaternion)
    if (camera.fov !== rig.camera.fov) {
      camera.fov = rig.camera.fov
      camera.updateProjectionMatrix()
    }

    const resume = smoothstep(frame,0,FRAMES_PER_NODE) * (1 - smoothstep(frame,resumeFrames,worksEntry))
    const gallery = smoothstep(frame,resumeFrames,worksEntry)
    const watching=s.project>=0 && frame>184 && frame<216 && !inContact
    const acting=s.acting.frame(dt,frame,inContact,s.call,s.pointer && s.seconds-s.lastInput<2.85)
    const nav=acting.state==='navigation'
    if(gl.domElement.dataset.behavior!==acting.state)gl.domElement.dataset.behavior=acting.state
    s.scrollLean=T.MathUtils.damp(s.scrollLean,inContact?0:clamp(gap/45,-1,1),6,dt)
    const destination=nav?s.navigation:watching?s.attention.set(stacked?.03:.81,(stacked?-.19:.18)-s.project*.193):s.mouse
    s.gaze.lerp(destination,1-Math.exp(-19*dt))
    s.eased.lerp(s.mouse,1-Math.exp(-4.6*dt))
    const angle = degToRad(4)
    const hero = 1-resume-gallery
    const turn = stacked && rig.original ? degToRad(-6)*hero : 0
    s.q.setFromEuler(s.rot.set(-s.eased.y*angle,turn-s.eased.x*angle,0))
    camera.position.sub(s.focus).applyQuaternion(s.q)
    const pullback = !rig.original ? Math.max(1,.525 / camera.aspect,compact ? 1.065 : 1)
      : stacked ? Math.max(.615 / camera.aspect, 1.52*hero + 1.12*resume + 1.39*gallery) : Math.max(1,1.19/camera.aspect)
    camera.position.multiplyScalar(pullback).add(s.focus)
    camera.quaternion.premultiply(s.q)
    if (rig.original) {
      const span = 2 * camera.position.distanceTo(s.focus) * Math.tan(degToRad(camera.fov/2))
      const flight=index>1 && index<2 ? Math.sin(index*Math.PI)**2 : 0
      const offset = stacked ? .023 * hero - .06 * resume + flight*.235 : -.184 * hero + .245 * resume + .196 * gallery
      camera.translateX(span * camera.aspect * offset)
      if (!stacked) camera.translateY(span * .048 * hero)
      if (stacked) {
        const low = size.height < 700 ? .18 : .126
        camera.translateY(span * (resume * low - .097 * hero - .077 * gallery - .19*flight))
      }
    } else if (compact) camera.translateX(-camera.position.distanceTo(s.focus) * .12 * resume)
    if(inContact) frameCall(camera,s.focus,s.call,stacked,s.eased)

    const {shot,pose:photo,mood,lid}=acting
    if((shot>0)!==gl.domElement.hasAttribute('data-printing'))
      gl.domElement.toggleAttribute('data-printing',shot>0)
    s.printPose.set(shot,photo)
    if(shot>0){
      s.q.setFromEuler(s.rot.set(degToRad([0,-4,3][photo]),degToRad([10,-21,32][photo]),degToRad([-5,6,-2][photo]),'YXZ'))
      s.b.set(0,.01,.6)
      s.a.set(0,0,2.15/(Math.min(camera.aspect,1)*Math.tan(degToRad(camera.fov/2)))).applyQuaternion(s.q).add(s.b)
      camera.position.lerp(s.a,shot)
      camera.quaternion.slerp(s.q,shot)
      s.focus.lerp(s.b,shot)
    }
    if(import.meta.env.DEV && pose!==null && !inContact){
      const turn=new URLSearchParams(location.search).get('angle')
      if(turn!==null){
        camera.rotation.set(0,degToRad(Number(turn)),0)
        s.focus.set(0,.14,0)
        camera.position.set(0,0,1.82/Math.tan(degToRad(camera.fov/2))).applyQuaternion(camera.quaternion).add(s.focus)
      }
    }
    camera.updateMatrixWorld()
    s.sky.set(inContact?5:index,s.eased.x,s.eased.y,inContact?1+s.call:0)

    // The compositor measures radial distance. Project onto the optical axis to
    // keep off-center subjects on the correct focal plane.
    const forward = camera.getWorldDirection(s.v)
    const depth = s.a.subVectors(s.focus,camera.position).dot(forward)
    const bokeh = inContact ? 2.21 : lerp(1.82,4.64,resume)
    const range = inContact ? 1.68 : lerp(1.95,.47,resume)
    if (economy) lens.focus(depth,range,bokeh)
    else if (dof.current) {
      dof.current.target?.copy(camera.position).addScaledVector(forward,depth)
      dof.current.bokehScale = bokeh
      dof.current.cocMaterial.focusRange = range
    }
    let settling = playing || s.eased.distanceToSquared(s.mouse) > .000001 || s.frame !== target
    const trace=s.tracing&&!inContact?smoothstep(frame,12,36)*(1-smoothstep(frame,112,144)):0
    const stepInk=clamp(trace-tracing.value,-dt*1.69,dt*1.69)
    tracing.value+=stepInk
    if(Math.abs(stepInk)>.0001)settling=true
    for (const eye of rig.eyes) {
      eye.obj.getWorldPosition(s.v).project(camera)
      const rest = rig.animate ? clamp(camera.rotation.y * .127,-.093,.093) : 0
      const follow=(nav||s.pointer||watching) && lid>.64 && shot===0 && (!inContact || s.call>.83)
      let yaw = follow ? rest+.202*Math.tanh((s.gaze.x-s.v.x)*1.12) : rest
      let pitch = follow ? .152*Math.tanh((s.v.y-s.gaze.y)*1.34) : .043*s.scrollLean
      if(inContact && rig.contact && eye.obj.parent){
        // Each eye sees a different point in its own local frame.
        const weight=smoothstep(s.call,.039,.11)*(1-smoothstep(s.call,.493,.673))
        eye.obj.parent.worldToLocal(s.a.copy(rig.contact.screen)).sub(eye.obj.position)
        yaw=lerp(yaw,.231*Math.tanh(Math.atan2(s.a.x,s.a.z)),weight)
        pitch=lerp(pitch,.398*Math.tanh(Math.atan2(-s.a.y,Math.hypot(s.a.z,s.a.x))),weight)
      }
      s.q.setFromEuler(s.rot.set(pitch,yaw,0)).multiply(eye.base)
      if (!gl.domElement.dataset.ready) eye.obj.quaternion.copy(s.q)
      else eye.obj.quaternion.slerp(s.q, 1 - Math.exp(-11*dt))
      if (eye.obj.quaternion.angleTo(s.q) > .0025) settling = true
    }
    if(gl.domElement.dataset.mood!==mood) gl.domElement.dataset.mood=mood
    if(acting.active) settling=true
    if (rig.animate?.(s.seconds,dt,frame,watching||nav?s.gaze:s.eased,nav||s.pointer||watching,s.call,mood,lid,acting.salute) || cut || s.call!==previousCall)
      gl.shadowMap.needsUpdate=true

    // Only count continuous motion. An idle tab is not a slow GPU.
    const grade=graphics>=0||opening()?undefined:s.budget(delta,!still && !!s.previous && pose===null,s.dpr,preset.min,
      Math.min(devicePixelRatio,preset.dpr),economy,inContact||acting.active)
    if(grade){
      if(grade.economy!==economy){
        setEconomy(grade.economy)
        gl.domElement.dataset.quality=grade.economy?'economy':'full'
      }
      if(grade.dpr!==s.dpr)setDpr(s.dpr=grade.dpr)
    }
    s.previous = Number(settling)
    const blinking=!still && rig.animate && pose===null && (blinkAt(s.seconds+.078)>0 || blinkAt(s.seconds)>0)
    if (settling || blinking) invalidate()
    const settled = s.frame===target ? String(Math.round(frame)) : ''
    if(gl.domElement.dataset.frame!==settled) gl.domElement.dataset.frame=settled
    if (!gl.domElement.dataset.ready) {
      if(!rig.call) gl.domElement.dataset.noCall='true'
      wake()
      gl.domElement.dataset.ready = 'true'
      gl.shadowMap.autoUpdate = !rig.original
      gl.shadowMap.needsUpdate = true
      invalidate()
    }
  })
  return <>
    <Env compact={compact} stacked={stacked} sky={state.sky} printPose={state.printPose}/>
    <primitive object={rig.scene}/>
    <EffectComposer ref={composer} multisampling={0} stencilBuffer={false} depthBuffer>
      {economy ? <primitive object={lens}/> : <>
        <DepthOfField ref={dof} target={[0,0,0]} height={preset.height} focusRange={1.95} bokehScale={3.2}/>
        <Bloom mipmapBlur intensity={.064} luminanceThreshold={.97} luminanceSmoothing={.17} />
        <SMAA />
      </>}
    </EffectComposer>
  </>
}

function supportsGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const supported = !!gl?.getExtension('EXT_color_buffer_float')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return supported
  } catch { return false }
}

export default function Scene({ fail, still }: {fail: () => void; still: boolean}) {
  const [rig,setRig] = useState<Rig>()
  const [ready,setReady] = useState(false)
  const warm = useCallback(() => setReady(true),[])
  useEffect(() => {
    let current: Rig | undefined, disposed = false
    painted().then(() => disposed ? undefined : createRig()).then(result => {
      if (!result) return
      if (disposed) return release(result.scene)
      if (!supportsGL()) {
        release(result.scene)
        fail()
        return
      }
      current = result
      setRig(result)
    }).catch(err => {
      if (import.meta.env.DEV) console.warn(err)
      fail()
    })
    return () => {
      disposed = true
      if (current) {
        current.mixer.stopAllAction()
        current.mixer.uncacheRoot(current.scene)
        release(current.scene)
      }
    }
  },[fail])
  if (!rig) return null
  return <Canvas frameloop={ready ? 'demand' : 'never'} shadows={{type:T.PCFShadowMap}} dpr={[.75,1.5]}
    camera={{position:[0,0,13],fov:23,near:.1,far:160}}
    gl={{ antialias:false,stencil:false,depth:true,alpha:false,toneMapping:T.ACESFilmicToneMapping }}>
    <Stage rig={rig} fail={fail} still={still} ready={ready} warm={warm}/>
  </Canvas>
}
