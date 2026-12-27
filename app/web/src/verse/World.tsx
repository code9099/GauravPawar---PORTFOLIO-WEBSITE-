import {useEffect,useMemo,useRef,useState} from 'react'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import * as T from 'three'
import {sculpt} from '../scene/portrait'
import {release} from '../scene/rig'
import type {Pose} from '../scene/director'
import {build} from './sets'
import type {Intent,StageProps} from './Studio'
const {damp,smoothstep,lerp}=T.MathUtils
const moods:Record<Intent,Pose>={Greeting:'Knowing',Listening:'Curious',AttentiveIdle:'Idle',Thinking:'Thinking',Explaining:'Working',Curious:'Curious',Smiling:'Knowing',Unsure:'Focused',DrinkingCoffee:'Focused',Goodbye:'ContactIdle'}

function titlePlate(title:string){
 const c=document.createElement('canvas')
 c.width=384;c.height=256
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#fff4da';ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle='#142e98';ctx.font='bold 24px monospace'
 ctx.fillText('GP   /   LIBRARY',24,42)
 ctx.fillRect(24,62,336,3)
 ctx.font='italic 52px Georgia'
 const split=title.length>16?title.indexOf(' ',Math.floor(title.length*.37)):-1
 ctx.fillText(split>0?title.slice(0,split):title,24,139,336)
 if(split>0)ctx.fillText(title.slice(split+1),24,198,336)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}
function Volume({id,title,index,selected,choose}:{id:string;title:string;index:number;selected:boolean;choose?:StageProps['choose']}){
 const mesh=useRef<T.Group>(null)
 const label=useMemo(()=>titlePlate(title),[title])
 useEffect(()=>()=>label.dispose(),[label])
 const [over,hover]=useState(false)
 const progress=useRef(0)
 const canvas=useThree(s=>s.gl.domElement)
 useFrame((_,dt)=>{
  const obj=mesh.current!
  progress.current=T.MathUtils.clamp(progress.current+(selected?1:-1)*dt*1.8,0,1)
  const a=smoothstep(progress.current,.23,1)
  const reach=smoothstep(progress.current,0,1)
  obj.position.set(lerp(2.45+index*.34,.25,a),lerp(1.252,-.46,a),lerp(-3.65,5,reach)+(over?.25:0)*(1-a))
  obj.rotation.y=-a*1.49
  obj.rotation.x=-a*.18
 })
 return <group ref={mesh} onPointerOver={()=>{hover(true);canvas.style.cursor='pointer'}} onPointerOut={()=>{hover(false);canvas.style.cursor=''}} onClick={e=>{e.stopPropagation();choose?.(id)}}>
  <mesh><boxGeometry args={[.322,1.71,1.25]}/><meshStandardMaterial color={over?'#ffcc32':'#fa552b'}/></mesh>
  {[-.6,.55,.62].map(y=><mesh key={y} position={[0,y,.63]}><boxGeometry args={[.32,.027,.02]}/><meshStandardMaterial color="#fff6ce"/></mesh>)}
  <mesh position={[.165,.18,0]} rotation={[0,Math.PI/2,0]}>
   <planeGeometry args={[1.06,.707]}/><meshBasicMaterial map={label}/>
  </mesh>
 </group>
}
function Stage({place,intent='AttentiveIdle',selected,list,choose,busy,skip,fail}:StageProps&{fail:()=>void}){
 const reading=place==='library',cafe=place==='cafe',work=place==='work'
 const {invalidate,size,gl}=useThree()
 const stage=useMemo(()=>{
  const rig=sculpt(),room=build(place)
  rig.contact.update(false,0)
  const pivot=rig.scene.getObjectByName('Portrait')!.parent!
  const eyes=['eye_left','eye_right'].map(k=>rig.scene.getObjectByName(k)!)
  return {rig,room,pivot,eyes,t:0,elapsed:0,previous:'',sip:0,point:new T.Vector2(),project:-1,read:0,turn:0}
 },[place])
 useEffect(()=>()=>{release(stage.rig.scene);release(stage.room.root)},[stage])
 useEffect(()=>{
  const gaze=(e:Event)=>{stage.project=(e as CustomEvent).detail}
  const canvas=gl.domElement
  canvas.addEventListener('webglcontextlost',fail)
  window.addEventListener('project-gaze',gaze)
  const timer=setInterval(()=>{if(!document.hidden)invalidate()},1000/(busy?12:size.width<600?24:30))
  return ()=>{clearInterval(timer);canvas.removeEventListener('webglcontextlost',fail);window.removeEventListener('project-gaze',gaze)}
 },[busy,fail,gl,invalidate,size.width,stage])
 useFrame(({camera,pointer},delta)=>{
  const dt=T.MathUtils.clamp(delta,.001,.075)
  const s=stage,t=s.t+=dt
  if(intent!==s.previous){s.previous=intent;s.elapsed=0}
  const beat=s.elapsed+=dt
  if(!gl.domElement.dataset.ready&&t>=2.99)gl.domElement.dataset.ready='true'
  const idle=cafe&&intent==='AttentiveIdle'
  const cycle=beat%29
  const drink=idle?smoothstep(cycle,15,16.65)*(1-smoothstep(cycle,17.45,19.06)):0
  s.sip=damp(s.sip,drink,drink<s.sip&&!idle?3:9,dt)
  const action=s.sip>.32?'DrinkingCoffee':intent
  if(gl.domElement.dataset.action!==action)gl.domElement.dataset.action=action
  const intro=cafe&&!skip?1-smoothstep(t,.23,1.57):0
  const study=reading&&!selected?1-smoothstep(t%13,8.3,9.15)*(1-smoothstep(t%13,10.8,11.77)):0
  s.read=damp(s.read,study,6,dt)
  s.turn=damp(s.turn,selected?1:0,5,dt)
  const nod=(['Explaining','Greeting','Goodbye'].includes(action)?Math.exp(-(((beat-(action==='Greeting'?1.65:.41))/.185)**2)):0)
  const glance=idle&&Math.sin(t*.82)>.88
  const x=reading?s.turn*1.8+.42*Math.sin(t*2.3):work&&s.project>=0?1.5:glance?-.67:pointer.x*.46
  const y=reading?-s.read:cafe?-intro:work&&s.project>=0?-.6*s.project:pointer.y*.54
  s.point.set(damp(s.point.x,x,7,dt),damp(s.point.y,y,7,dt))
  for(const eye of s.eyes){
   eye.rotation.x=.21*s.read+.18*intro-.125*s.point.y-.045+.105*s.sip
   eye.rotation.y=.169*s.point.x
  }
  s.rig.animate(t,dt,0,s.point,true,0,reading?'Focused':work?'Working':moods[action],2,nod)
  s.pivot.rotation.x-=.086*s.turn
  s.pivot.rotation.x+=.304*s.read+.31*intro+.107*s.sip-.065
  s.pivot.rotation.y+=.24*s.turn-.14*intro
  s.room.animate(s.sip,smoothstep(t%16,4.4,5.86))
  const ratio=size.width/size.height
  const mobile=ratio<1.34
  const cam=camera as T.PerspectiveCamera
  const shift=reading?.044:work?.02:cafe&&!mobile?-.112:0
  cam.position.set(.1*Math.sin(t*.28)+.17*s.point.x,1.63+intro*.59,12.25+intro*1.21+Math.max(0,1.18-ratio)*5)
  cam.lookAt(0,-1.14-intro*.85,0)
  cam.setViewOffset(size.width,size.height,size.width*shift,0,size.width,size.height)
 })
 return <>
   <color attach="background" args={['#483b33']}/>
   <fog attach="fog" args={[work?'#232967':'#edb783',14,work?30:37]}/>
   <hemisphereLight args={['#eff6ff','#e9cab4',1.68]}/>
   <directionalLight color="#fff4ea" position={[reading?-4:4,5,5.7]} intensity={2.03} castShadow shadow-mapSize={[512,512]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-normalBias={.025} shadow-bias={-.0003} shadow-intensity={.48}/>
   <directionalLight color="#e0edff" position={[reading?4:-4,2,2]} intensity={.88}/>
   <directionalLight color={work?'#91cbff':'#ffe7a5'} position={[-3,4,-4]} intensity={3.35}/>
   <primitive object={stage.room.root}/><primitive object={stage.rig.scene}/>
   {list?.slice(0,6).map((b,i)=><Volume key={b.id} id={b.id} title={b.title} index={i} selected={b.id===selected} choose={choose}/>)}
 </>
}
export default function World(props:StageProps&{fail:()=>void}){
 return <Canvas shadows={props.busy?false:true} camera={{fov:34,near:.2,far:52}} dpr={props.inferring?.75:props.busy?1:[1,1.35]} frameloop="demand" gl={{antialias:true,alpha:false,toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:1.11}}><Stage {...props}/></Canvas>
}
