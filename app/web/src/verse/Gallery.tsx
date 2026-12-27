import {useEffect,useState,useRef} from 'react'
import {site} from './routes'
import {prints,exhibits} from './exhibition'
import {walk} from './walk'
import Directory from './Directory'
import Settings from '../ui/Settings'
import {useStore} from '../store'
import './gallery.css'

const notes=[
 'With my co-founder at AnytimeLLM. Building it meant learning how to find customers and negotiate a price as well as how to write the software.',
 'My earliest portrait in this collection. A knitted hat, a row of beads and a small smile.',
 'Taking a break on the grass with a hackathon team. A group portrait among the backpacks and water bottles.',
 'Two figures in the clearing. One of us was built from snow.',
 'A winter walk, framed by fallen trees and a shaft of sunlight.',
 'The mountains fill half the picture. My attention was on the dog.',
 'A hackathon selfie. Four people, a little too much sunlight and one frame.',
 'An outing with Kavyarang. We needed almost every step to fit everyone in.',
 'A cultural gathering with Kavyarang, dressed for the occasion.',
 'With my Kavyarang medal at VIPS-TC.',
 'At the VIPS podium. A view from the other side of the audience.',
 'Another view of the medals at VIPS-TC, this time with the Kavyarang group.',
 'At a creative writing competition. A sheet of paper, a pen and a room full of people thinking.',
 'Speaking to a classroom. From here I could see every face in the room.',
 'I captained Lafzon Ke Legend to victory in the Literature Premier League. These are the trophy and medals I brought home.'
]
// Photographs that continue somewhere else on the site.
const onward:Record<string,[string,string]>={'01':['work/#bench/0/Product','See what we built'],'13':['library/','Visit the writing desk'],'15':['library/','Visit the writing desk']}
export default function Gallery({archive}:{archive:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),controller=useRef<ReturnType<typeof walk>|null>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const [mode,setMode]=useState<'start'|'free'|'tour'>('start')
 const [failed,fail]=useState(false),[selected,select]=useState(-1),[hover,hint]=useState(-1)
 const photo=exhibits[selected]?.photo
 const [progress,loaded]=useState(0)
 const [playing,play]=useState(false)
 const quality=useStore(s=>s.graphics)
 const [modal,show]=useState('')
 useEffect(()=>{
  if(failed)return
  try{controller.current=walk(canvas.current!,select,hint,()=>fail(true),loaded)}
  catch(error){console.error(error);queueMicrotask(()=>fail(true))}
  return ()=>controller.current?.dispose()
 },[failed])
 useEffect(()=>{controller.current?.quality(quality)},[quality,failed])
 useEffect(()=>{
  if(modal){controller.current?.reset();dialog.current?.showModal()}
  else dialog.current?.close()
 },[modal])
 useEffect(()=>{
  if(mode!=='tour'||!playing||modal||selected<0)return
  const timer=setTimeout(()=>{if(selected===exhibits.length-1)play(false);else controller.current?.step(1)},7500)
  return ()=>clearTimeout(timer)
 },[mode,playing,modal,selected])
 // Keep one same-page history entry during inspection, even across tour steps.
 const inspecting=selected>=0||mode==='tour'
 useEffect(()=>{
  if(!inspecting||history.state?.gallery)return
  history.pushState({gallery:true},'')
 },[inspecting])
 useEffect(()=>{
  function back(){
   show('')
   setMode('free')
   controller.current?.close()
  }
  window.addEventListener('popstate',back)
  return ()=>window.removeEventListener('popstate',back)
 },[])
 function exit(){
  if(history.state?.gallery)history.back()
  setMode('free');controller.current?.free()
 }
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(modal||e.target instanceof HTMLSelectElement)return
   if(e.key==='Escape'&&history.state?.gallery)history.back()
   else if(selected>=0&&['ArrowRight','ArrowLeft'].includes(e.key))controller.current?.step(e.key==='ArrowRight'?1:-1)
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 },[modal,selected,mode])
 function enter(tour:boolean){
  show('');play(false);setMode(tour?'tour':'free');controller.current?.enter()
  if(tour)controller.current?.inspect(0)
 }
 const links=<><button onClick={()=>show('collection')}>Photo collection</button><button onClick={archive}>Milestones</button></>
 return <main className="exhibit">
 <canvas aria-label="Photography exhibition" ref={canvas} tabIndex={0}/>
 <header><a href={site()}>← &nbsp; Portfolio</a>
 <span><Directory/><Settings/>{!failed&&<button aria-label="Controls" onClick={()=>show('help')}>?</button>}</span></header>
 {mode==='tour'&&<button className="leave" onClick={exit}>Exit tour</button>}
 {mode==='free'&&!photo&&<button className="leave" onClick={()=>{controller.current?.leave();setMode('start')}}>Entrance</button>}
 {mode==='start'||failed?<section className="arrival">
 <small role="status">{progress<100&&!failed?'Lighting the room · '+progress+'%':''}</small>
 <h1>Moments that made me</h1>
 {!failed?<div><button onClick={()=>enter(false)}>Enter the exhibition</button>
 <button onClick={()=>enter(true)}>Guided tour</button></div>:<p>3D unavailable. Browse the photographs below.<button onClick={()=>fail(false)}>Retry</button></p>}
 <span role="group" aria-label="Exhibition collections">{links}</span></section>:photo?<section key={photo.id} className="caption" aria-live="polite">
 <span role="group" aria-label="Print controls" className="details">{mode==='tour'&&<button onClick={()=>play(!playing)}>{selected+1} / 17 · {playing?'Pause':'Play'}</button>}
 <small>{selected===15?'Drag to rotate · ':''}Pinch or scroll to zoom</small></span>
 <h2>{photo.title}</h2><p>{notes[Number(photo.id)-1]}{onward[photo.id]&&<> <a className="onward" href={site(onward[photo.id][0])}>{onward[photo.id][1]} →</a></>}</p>
 <div><button onClick={()=>controller.current?.step(-1)}>← Prev</button>
 <button onClick={()=>show('image')}>Enlarge</button>
 <button onClick={()=>controller.current?.step(1)}>Next →</button>
 {mode==='free'&&<button onClick={()=>history.state?.gallery?history.back():controller.current?.close()}>Close</button>}</div>
 </section>:mode==='free'&&<>{hover>=0?<button className="cue" onClick={()=>controller.current?.inspect(hover)}>{exhibits[hover].photo.title} · Inspect</button>:<p className="guide">Drag to look · Tap floor to walk · Select a print</p>}</>}
 <dialog ref={dialog} onCancel={()=>show('')} aria-label={modal==='image'?photo?.title:modal==='collection'?'All photographs':'Exhibition controls'}>
 <button onClick={()=>show('')}>Close ×</button>
 {modal==='collection'?<div className="printlist"><h2>All photographs</h2>{prints.map(({photo:p})=><figure key={p.id}><a href={site(p.full)} target="_blank" rel="noreferrer"><img loading="lazy" src={site(p.thumb)} alt={p.caption}/>{p.title} ↗</a><figcaption>{notes[Number(p.id)-1]}</figcaption></figure>)}</div>:modal==='image'&&photo?<a className="native-photo" href={site(photo.full)} target="_blank" rel="noreferrer" title="Open at original size"><img src={site(photo.full)} alt={photo.caption}/></a>:<>
 <h2>Inside the exhibition</h2>
 <p>Zoom with + or −. Rotate the cup with A and D.</p>
 <p>Drag to look. Walk with WASD, arrows, the wheel or a tap on the floor. Select a print or aim and press E. Use ← → to change prints and Esc to return or release the mouse.</p>
 <button onClick={()=>{show('');controller.current?.enter();exit()}}>Explore freely</button>
 <button onClick={()=>enter(true)}>Guided tour</button>
 {typeof HTMLCanvasElement.prototype.requestPointerLock==='function'&&mode==='free'&&!photo&&<button onClick={()=>{show('');canvas.current?.requestPointerLock()?.catch(()=>show('help'))}}>Mouse look</button>}
 <span role="group" aria-label="Exhibition collections">{links}</span></>}
 </dialog></main>
}
