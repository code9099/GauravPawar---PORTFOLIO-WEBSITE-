import {useEffect,useState,type ComponentType} from 'react'
import {room,site,places,listening} from './routes'
import Directory from './Directory'
import Settings from '../ui/Settings'
import MusicLayer from '../music/Layer'
import {Mark} from '../ui/Orbit'
import {useStore} from '../store'
import './rooms.css'
const experiences={
  cafe:()=>import('./Cafe'),
  library:()=>import('./Library'),
  achievements:()=>import('./Wall'),
  work:()=>import('./Workshop'),
  'on-repeat':()=>import('../music/Page'),
  review:()=>import('../ui/Review')
}
const arriving:Promise<{default:ComponentType}>=experiences[room||'cafe']()
const [,title,theme]=places.find(p=>p[0]===room)!
const flat=room==='on-repeat'||room==='review'
// Names the room while its 3D set loads. It sits above the canvas, never takes
// input, and leaves with the first frame, any interaction, or after three seconds.
function Threshold(){
  const [stage,set]=useState<'in'|'out'|''>('in')
  useEffect(()=>{
    const leave=()=>set(s=>s==='in'?'out':s)
    const poll=setInterval(()=>{if(document.querySelector('.verse canvas[data-ready]'))leave()},80)
    const timer=setTimeout(leave,3000)
    const input=['pointerdown','keydown','wheel'] as const
    for(const e of input)window.addEventListener(e,leave,{passive:true})
    return ()=>{clearInterval(poll);clearTimeout(timer);for(const e of input)window.removeEventListener(e,leave)}
  },[])
  return stage&&<p className="threshold" data-stage={stage} aria-hidden onAnimationEnd={()=>{if(stage==='out')set('')}}>
    <span>{title}</span><em>{theme}</em></p>
}
export default function Rooms(){
  // Plain state, because Suspense holds a finished page back for 300 ms after its fallback.
  const [Room,enter]=useState<ComponentType|null>(null)
  const [lost,lose]=useState(false)
  useEffect(()=>{arriving.then(m=>enter(()=>m.default),()=>lose(true))},[])
  const still=useStore(s=>s.still)
  return <div className={'verse '+room+(still?' still':'')}>
    <div role="navigation" className="mapbar" aria-label="Portfolio"><a href={site()} aria-label="Home"><Mark/></a>
    <span>{title}</span>
    <Directory/><Settings/></div>
    {Room?<Room/>:lost?<p className="opening" role="alert">This page didn’t load. <a href="">Try again</a> or go <a href={site()}>home</a>.</p>:(still||flat)&&<p className="opening">{title}</p>}
    {!still&&!flat&&!lost&&<Threshold/>}
    {listening&&<MusicLayer/>}
  </div>
}
