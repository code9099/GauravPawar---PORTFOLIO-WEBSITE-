import {useEffect,useRef,useState,type ReactNode} from 'react'
import {mount,type SetDesign} from './interior'
import {ambience,cue} from '../audio'
import {useStore} from '../store'
import {painted} from '../paint'
import './place.css'
import {site} from './routes'
function hasVisited(title:string){
 try{return !!sessionStorage.getItem(title)}catch{return false}
}
export default function Place({design,title,items,children,library=false,focus}:{focus?:string;design:SetDesign;title:string;items:string[];children:(key:string,choose:(s:string)=>void)=>ReactNode;library?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),engine=useRef<ReturnType<typeof mount>|null>(null)
 const wish=useRef<Partial<ReturnType<typeof mount>['state']>>({})
 const [guided,guide]=useState(false)
 const [key,set]=useState(''),[lamp,toggle]=useState(true),[fallback,fail]=useState(false)
 const {still,sound,graphics:tier,set:prefer}=useStore()
 const [arrived,cut]=useState(()=>hasVisited(title))
 const skip=arrived||still
 const dialog=useRef<HTMLDialogElement>(null)
 function choose(s:string){
  cut(true)
  if(s==='Lamp'){toggle(l=>!l);return}
  if(!history.state?.visit)history.pushState({visit:true},'')
  set(s)
 }
 useEffect(()=>{
  let left=false
  void painted().then(()=>{
   if(left)return
   try{engine.current=mount(ref.current!,design,choose,hasVisited(title),library);Object.assign(engine.current.state,wish.current)}
   catch{fail(true)}
  })
  const timer=setTimeout(()=>{cut(true);try{sessionStorage.setItem(title,'1')}catch{/* Storage is optional. */}},2500)
  // On Repeat opens above an inspection and returns to it.
  const back=()=>{if(location.hash==='#on-repeat'||history.state?.visit)return;guide(false);set('')}
  window.addEventListener('popstate',back)
  return ()=>{left=true;clearTimeout(timer);engine.current?.dispose();engine.current=null;window.removeEventListener('popstate',back)}
 },[design,title,library])
 useEffect(()=>{
  // Kept for an engine that is still waiting for the first paint.
  wish.current={key:key==="Conversation"&&focus?focus:key,lamp,tier,skip}
  if(engine.current)Object.assign(engine.current.state,wish.current)
 },[focus,key,lamp,tier,skip])
 useEffect(()=>ambience(library?'birds':'rain'),[library])
 useEffect(()=>{
  if(key)cue(library?'page':key==='Record player'?'needle':'cup')
 },[key,library])
 useEffect(()=>{
  if(!key){dialog.current?.close();return}
  const timer=setTimeout(()=>{if(!dialog.current?.open)dialog.current?.showModal()},fallback||still?0:library?850:240)
  return ()=>clearTimeout(timer)
 },[key,library,fallback,still])
 return <main className="place" data-fallback={fallback}>
 <canvas ref={ref} aria-label={title}/>
 <div className="place-tools">
 {sound&&<a href={site('interiors/sound.txt')} target="_blank" rel="noreferrer">Credits</a>}<button aria-pressed={sound} onClick={()=>prefer({sound:!sound})}>{sound?'Mute':library?'Room tone':'Rain sound'}</button>
 {!fallback&&<><button aria-pressed={lamp} onClick={()=>choose('Lamp')}>Lamp {lamp?'on':'off'}</button>
 <button onClick={()=>{if(engine.current)engine.current.state.home++}}>Reset view</button></>}
 </div>
 {!fallback&&<div className="place-steps">
 <button aria-label="Step forward" onClick={()=>engine.current?.step(-1.1)}>↑</button>
 <button aria-label="Step back" onClick={()=>engine.current?.step(1.1)}>↓</button>
 </div>}
 <div className="place-menu">
 <small>{fallback?'Text edition':'WASD to walk · Drag to look · Tap floor to move'}</small>
 <h1>{title}</h1>{!library&&<p>Coffee's on me. What would you like to know?</p>}
 {!skip&&<button onClick={()=>cut(true)}>Skip arrival</button>}
 <div><button onClick={()=>choose(items[0])}>{items[0]}</button><button onClick={()=>{guide(true);choose(items[0])}}>Guided visit</button>{items.slice(1).map(s=><button key={s} onClick={()=>choose(s)}>{s}</button>)}</div>
 </div>
 <dialog ref={dialog} aria-label={key} data-reading={library} onCancel={e=>{e.preventDefault();history.back()}}>
 <button onClick={()=>history.back()}>Close ×</button>
 <div className="room-copy" key={key}>{key&&children(key,choose)}</div>
 {guided&&<button onClick={()=>{const next=items[items.indexOf(key)+1];if(next)choose(next);else history.back()}}>{items.indexOf(key)===items.length-1?'Finish visit':'Next stop →'}</button>}
 </dialog></main>
}
