import {useEffect,useRef,useState} from 'react'
import {milestones,categories,caseURL,type Achievement} from '../knowledge/catalog'
import {site} from './routes'
import Gallery from './Gallery'

function Story({entry,close}:{entry:Achievement;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 return <dialog ref={ref} className="story" aria-labelledby="story-name" onClose={close}>
  <button onClick={()=>ref.current?.close()} aria-label="Close story">×</button>
  <small>{entry.category}</small><h2 id="story-name">{entry.title}</h2>
  <strong>{entry.event}</strong><p>{entry.summary}</p>
  {entry.contribution&&<><h3>My contribution</h3><p>{entry.contribution}</p></>}
  {entry.learned&&<p>{entry.learned}</p>}
  <p>{[entry.date,entry.organizer,entry.classification,entry.source].filter(Boolean).join(' · ')}</p>
  {entry.media&&<img src={site(entry.media)} alt={'Evidence for '+entry.event}/>}
  {entry.post&&<a href={entry.post}>Original post ↗</a>}
  {entry.project&&<a href={caseURL(entry.project)}>Explore the project ↗</a>}
  {entry.writing&&<a href={site('library/#'+entry.writing)}>Reading room ↗</a>}
 </dialog>
}
function Archive(){
 const [category,filter]=useState('All')
 const [id,set]=useState(location.hash.slice(1))
 useEffect(()=>{
  const sync=()=>set(location.hash.slice(1))
  window.addEventListener('hashchange',sync)
  return ()=>window.removeEventListener('hashchange',sync)
 },[])
 const active=milestones.find(m=>m.id===id)
 const list=milestones.filter(m=>category==='All'||m.category===category||(category===categories[0]&&m.project))
 return <main className="wall">

  <section><h1>The Memory <em>Wall.</em></h1>

   <select aria-label="Filter milestones" value={category} onChange={e=>filter(e.target.value)}>
    {['All',...categories].map(c=><option key={c} value={c}>{c==='All'?'All entries':c}</option>)}
   </select>
   <div className="pins">{list.map(m=><a href={'#'+m.id} key={m.id} className={'pin '+m.id}>
     <small>{m.classification??'Ranking'} &nbsp; ↗</small><strong>{m.title}</strong><span>{m.event}</span>
    </a>)}
    {!list.length&&<p>No public entries in this collection yet.</p>}
   </div>
  </section>
  {active&&<Story entry={active} close={()=>{history.replaceState(null,'',location.pathname);set('')}}/>}
 </main>
}
export default function Wall(){
 const [archive,set]=useState(!!location.hash)
 return archive?<><button className="back-exhibit" onClick={()=>{history.replaceState(null,'',location.pathname);set(false)}}>← Exhibition</button><Archive/></>:<Gallery archive={()=>set(true)}/>
}
