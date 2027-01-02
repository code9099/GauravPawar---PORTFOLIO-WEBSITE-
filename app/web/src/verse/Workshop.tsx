import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {profile} from '../data/profile'
import {architecture} from '../data/architecture'
import {site} from './routes'
import {experienceGroups,resume} from '../knowledge/resume'
import {useStore} from '../store'
import {desks,run} from './traces'
import type {build} from './bench'
import './workshop.css'

const Gallery=lazy(()=>import('../ui/Works'))
const code='https://github.com/code9099/anytimellm/blob/main/backend/app/'
function links(i:number){
 const p=profile.projects[i]
 if(!p)return null
 return <div className="labLinks"><a href={'#work/'+p.slug}>Case study ↗</a><a href={p.repository}>GitHub {i?'· private':'↗'}</a>{p.url&&<a href={p.url}>{i?'Marketplace sign-in':'Product website'} ↗</a>}</div>
}
function Inspector({i}:{i:number}){
 const [test,choose]=useState(0),[shop,tenant]=useState(0),[at,step]=useState(0),[playing,play]=useState(false)
 const nodes=run(i,test,shop),last=nodes.length-1
 const compare=i===0&&test<2&&at===last?run(0,test,1-shop).at(-1):undefined
 function go(n:number){step(n);play(false)}
 useEffect(()=>{
  if(!playing)return
  const id=setTimeout(()=>{step(at+1);if(at+1===last)play(false)},1450)
  return ()=>clearTimeout(id)
 },[playing,at,last])
 return <>
 <p>Conceptual trace · synthetic data · local only</p>
 <div className="labRow"><select aria-label="Test case" value={test} onChange={e=>{go(0);choose(+e.target.value)}}>{desks[i].tests.map((v,j)=><option key={v} value={j}>{v}</option>)}</select>
 {!i&&<select aria-label="Business" value={shop} onChange={e=>{go(0);tenant(+e.target.value)}}><option value="0">Cedar</option><option value="1">Ash</option></select>}</div>
 <svg className="traceRail" viewBox="0 0 400 40" aria-label="Execution progress" role="img">
 {nodes.map(([name],n)=>{
  const x=18+n*364/last
  return <g key={n}>
   {n>0&&<path d={'M'+(x-364/last+14)+' 20 H'+(x-16)+' m-6 -5 l6 5 -6 5'} stroke={n<=at?'#935421':'#88959b'} fill="none" strokeWidth="2"/>}
   <circle cx={x} cy="20" r="13" fill={n===at?'#ffcb90':n<at?'#263f4c':'#e3e7e5'}/>
   <text x={x} y="24" textAnchor="middle" fill={n<at?'white':'#142632'} fontSize="12">{n+1}</text>
   <title>{name}</title>
  </g>
 })}
 </svg>
 <div className="paths" role="group" aria-label="Request flow">{nodes.map(([name],n)=><button key={n} aria-pressed={n===at} onClick={()=>go(n)}>{n+1} · {name}{n<last?' →':''}</button>)}</div>
 <section className="payload" aria-live="polite"><small>OUTPUT / 0{at+1}</small><strong>{nodes[at][2]}</strong><p>{nodes[at][1]}</p>
 {compare&&<><hr/><p>Same input · {shop?'Cedar':'Ash'} catalogue and policy</p>
 <strong>{compare[2]}</strong>
 <button onClick={()=>tenant(1-shop)}>Swap businesses ⇄</button></>}
 </section>
 <div className="labRow"><button disabled={!at} onClick={()=>go(at-1)}>← Back</button><button className="amber" onClick={()=>{if(at===last)step(0);play(!playing)}}>{playing?'Pause':at===last?'Replay':'Play trace'}</button><button disabled={at===last} onClick={()=>go(at+1)}>Step →</button></div>
 </>
}
function Station({i,start}:{i:number;start:string}){
 const [view,set]=useState(start)
 const d=desks[i],p=profile.projects[i],a=p&&architecture[p.slug]
 return <>
 <small>BENCH 0{i+1} / {d.role}</small><h2>{d.name}</h2>
 <div className="labRow">{['Product','Trace','Notebook'].map(s=><button key={s} aria-pressed={view===s} onClick={()=>set(s)}>{s}</button>)}</div>
 {view==='Trace'?<Inspector i={i}/>:view==='Product'?<>
 <p>{d.purpose}</p><p>{d.part}</p>
 {a?.capture&&<figure><img alt={a.caption} src={site('works/'+a.capture)}/><figcaption>{a.caption}</figcaption></figure>}
 {a&&<p>{a.stack}</p>}
 <button onClick={()=>set('Trace')}>Test the workflow →</button>
 </>:<>
 <h3>Engineering trade-off</h3><p>{d.note}</p><h3>Evidence</h3><p>{d.proof}</p>
 {i===0&&<><div className="labLinks"><a href={code+'main.py'}>FastAPI routers ↗</a><a href={code+'routers/webhook.py'}>WhatsApp handler ↗</a></div><a href={site('achievements/')}><img src={site('personal/01-thumb.webp')} alt="AnytimeLLM co-founders"/>Memory Wall · Photograph 01 ↗</a></>}
 </>}
 {links(i)}</>
}
function enter(i:number,view='Trace',guided=false){
 const hash='#bench/'+i+'/'+view+(guided?'/tour':'')
 history[location.hash.startsWith('#bench/')?'replaceState':'pushState']({lab:true},'',hash)
 window.dispatchEvent(new Event('hashchange'))
}
function close(){
 if(history.state?.lab)history.back()
 else{history.replaceState(null,'',location.pathname);window.dispatchEvent(new Event('hashchange'))}
}
export default function Workshop(){
 const [hash,sync]=useState(location.hash),[explore,set]=useState(false),[status,report]=useState('loading')
 const tier=useStore(s=>s.graphics)
 const [wide,expand]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null),engine=useRef<ReturnType<typeof build>|null>(null),panel=useRef<HTMLDialogElement>(null)
 const legacy=hash.startsWith('#work/')||hash==='#works'
 const match=/^#bench\/([0-4])\/(Product|Trace|Notebook)(\/tour)?$/.exec(hash)
 const i=match?+match[1]:-1
 useEffect(()=>{
  const update=()=>sync(location.hash)
  window.addEventListener('hashchange',update);window.addEventListener('popstate',update)
  return ()=>{window.removeEventListener('hashchange',update);window.removeEventListener('popstate',update)}
 },[])
 useEffect(()=>{
  if(legacy)return
  let dead=false
  void import('./bench').then(({build})=>{
   if(dead)return
   engine.current=build(ref.current!,enter,()=>report('ready'),()=>report('fallback'))
   Object.assign(engine.current.state,{station:-1,locked:!!document.querySelector('.lab dialog[open]')})
  }).catch(()=>{if(!dead)report('fallback')})
  return ()=>{dead=true;engine.current?.dispose();engine.current=null}
 },[legacy])
 useEffect(()=>{
  if(engine.current)Object.assign(engine.current.state,{station:i===4?-1:i,locked:i>=0,tier})
  const el=panel.current
  if(!el)return
  if(i<0)el.close()
  else{if(!el.open)el.showModal();el.scrollTop=0}
 },[i,status,tier,legacy])
 if(legacy)return <><a className="labReturn" href="#">← Engineering Workshop</a><Suspense fallback={<p>Opening case studies…</p>}><Gallery/></Suspense></>
 return <main className="lab">
 <canvas ref={ref} aria-label="Workshop floor"/>
 <span className="labHint"/>
 <header className="labHead">
 {explore?<><button onClick={()=>{set(false);if(engine.current)engine.current.state.reset++}}>Reset view</button></>:null}
 <button onClick={()=>enter(4)}>Quick technical review ↗</button></header>
 <div className="labFoot">
 {!explore?<><small>GAURAV PAWAR &nbsp; / &nbsp; AI & SOFTWARE</small><h1>The Engineering<br/><em>Workshop</em></h1>
 <div className="labRow"><button className="amber" onClick={()=>set(true)}>Explore the Workshop →</button><button onClick={()=>enter(0,'Product',true)}>Guided visit</button></div></>:<>
 <small>{status==='ready'?'WASD or arrows · Drag to look · Tap the floor or a monitor':'Select a bench below'}</small>
 <div className="labRow">{desks.map((d,j)=><button key={d.name} onClick={()=>enter(j)}>0{j+1} {d.name}</button>)}<a href="#works">Gallery ↗</a></div>
 </>}
 {status!=='ready'&&<p role="status">{status==='loading'?'Preparing 3D · All project notes are available now.':'Text edition · All technical exhibits are available.'}</p>}
 </div>
 {explore&&status==='ready'&&<div className="labSteps"><button aria-label="Step forward" onClick={()=>engine.current?.step(-1)}>↑</button><button aria-label="Step back" onClick={()=>engine.current?.step(1)}>↓</button></div>}
 <dialog ref={panel} className={i===4?'review':wide?'wide':''} aria-label="Technical inspection" onCancel={e=>{e.preventDefault();close()}}>
 <button className="labClose" onClick={close}>Close ×</button>
 {i!==4&&<button className="labExpand" aria-pressed={wide} onClick={()=>expand(!wide)}>{wide?'Compact':'Expand'}</button>}
 {i===4?<><small>QUICK TECHNICAL REVIEW</small><h2>Gaurav Pawar</h2><p>{profile.headline} · {profile.degree}</p>
 <div className="labLinks"><a href={profile.github}>GitHub ↗</a><a href={profile.linkedin}>LinkedIn ↗</a><a href={'mailto:'+profile.email}>{profile.email}</a><a {...resume}>Résumé ↓ TXT</a></div>
 <section><h3>Experience &amp; open source</h3><p>{profile.experienceSummary}</p>
 {experienceGroups.map(group=><div key={group.title}><h4>{group.title}</h4>{group.entries.map(e=><p key={e.id}><strong>{e.organization}</strong> · {e.role}{e.period?' · '+e.period:''}</p>)}</div>)}
 <div className="labLinks"><a href={site('review/#r-experience')}>Full experience and evidence ↗</a></div></section>
 {desks.map((d,j)=><section key={d.name}><h3>{d.name}</h3><small>{d.role}</small><p>{d.part}</p>{j<3&&<p>{architecture[profile.projects[j].slug].stack}</p>}<button onClick={()=>enter(j)}>Inspect system →</button>{links(j)}</section>)}</>:match&&<>
 <Station key={hash} i={i} start={match[2]}/>
 <div className="labRow"><button onClick={()=>enter(4)}>All projects</button>{i<3?<button onClick={()=>enter(i+1,'Product',!!match[3])}>Next bench →</button>:<button onClick={close}>Finish visit</button>}</div></>}
 </dialog></main>
}
