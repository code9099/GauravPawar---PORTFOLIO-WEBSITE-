import {useEffect,useRef,useState} from 'react'
import Studio,{type Intent} from './Studio'
import {instant,compatible,localModel,type Reply,type ConversationProvider} from './conversation'
import {useStore} from '../store'

const welcome='Hey! Glad you could make it. What are we talking about today?'
const suggestions:Record<string,string[]>={
 anytimellm:['How does retrieval work?','Paying customers?','What stack?'],
 zariya:['What was your role?','Which tools?','BHASHINI result?'],
 janconnect:['How does it work?','What stack?','What was your contribution?']
}
function Source({reply}:{reply:Reply}){
 return reply.href?<a href={reply.href} title={reply.source}>{reply.label} ↗</a>:null
}
export default function Cafe(){
 const [turns,save]=useState<{q:string;reply:Reply}[]>([])
 const [q,type]=useState(''),[busy,wait]=useState(false),[draft,write]=useState('')
 const still=useStore(s=>s.still)
 const [skip,cut]=useState(still),[pose,act]=useState<Intent>('Greeting')
 const [mode,set]=useState<'Instant'|'Loading'|'Generative'>('Instant')
 const [notice,announce]=useState(''),[capable,allow]=useState(false)
 const [progress,update]=useState(0)
 const transcript=useRef<HTMLDialogElement>(null),opt=useRef<HTMLDialogElement>(null)
 const provider=useRef<ConversationProvider>(instant),seq=useRef(0)
 const input=useRef<HTMLInputElement>(null)
 const reply=turns.at(-1)?.reply
 const subtitle=useRef<HTMLDivElement>(null)
 const prompts=suggestions[reply?.subject??'']??['What is AnytimeLLM?','BHASHINI result?','What are you reading?']
 useEffect(()=>{
  compatible().then(allow)
  const timer=setTimeout(()=>{cut(true);act(p=>p==='Greeting'?'AttentiveIdle':p)},3100)
  return ()=>{clearTimeout(timer);provider.current.stop()}
 },[])
 useEffect(()=>{
  if(['Greeting','Listening','Thinking','AttentiveIdle'].includes(pose))return
  const timer=setTimeout(()=>act('AttentiveIdle'),pose==='Explaining'?4000:2150)
  return ()=>clearTimeout(timer)
 },[pose,turns])
 // Terminating the worker resolves its pending promise with the retrieved answer.
 // Stop also changes the request ID, discarding that answer.
 function reset(){
  provider.current.stop();provider.current=instant;set('Instant');update(0)
 }
 function stop(){
  seq.current++;if(busy&&mode==='Generative')reset()
  wait(false);write('');act('AttentiveIdle')
 }
 function load(){
  opt.current?.close()
  set('Loading');announce('')
  const failed=()=>{reset();announce('Model unavailable. Back to Instant.')}
  try{provider.current=localModel(update,()=>set('Generative'),failed)}catch{failed()}
 }
 async function ask(question:string){
  const text=question.trim()
  if(!text||busy)return
  const id=++seq.current
  if(subtitle.current)subtitle.current.scrollTop=0
  type('');cut(true);act('Thinking');wait(true)
  const [answer]=await Promise.all([(mode==='Generative'?provider.current:instant).answer(text,reply?.subject,write),
   new Promise(resolve=>setTimeout(resolve,still?0:470))])
  if(seq.current!==id)return
  save(v=>[...v,{q:text,reply:answer}])
  wait(false);write('');act(answer.intent)
 }
 return <main>
  <Studio place="cafe" inferring={busy&&mode==='Generative'} busy={busy&&mode==='Generative'||mode==='Loading'} intent={busy?'Thinking':q?'Listening':pose} skip={skip}/>
  <div className="tabletop">
   <h1>The Coffee <em>Table.</em></h1>
   {!skip&&<button className="skip" onClick={()=>{cut(true);act('Smiling')}}>Skip arrival ↘</button>}
  </div>
  <div className="counter">
   <div ref={subtitle} className="subtitle" role="status" aria-busy={busy} tabIndex={0}>
    {busy?draft||'Let me think…':reply?<>{reply.text} <Source reply={reply}/></>:welcome}
   </div>
   <form onSubmit={e=>{e.preventDefault();void ask(q)}}>
    <input ref={input} aria-label="Ask Gaurav" placeholder="Ask me something…" maxLength={420} value={q}
      onFocus={()=>{cut(true);act('Curious')}} onChange={e=>type(e.target.value)}/>
    {busy?<button type="button" onClick={stop}>Stop</button>:<button disabled={!q.trim()} type="submit">Ask ↗</button>}
   </form>
   <div className="prompts">{prompts.map(p=><button key={p} disabled={busy} onClick={()=>ask(p)}>{p}</button>)}</div>
   <div className="slip"><span>AI portrait · {mode==='Instant'?'Instant knowledge base':mode==='Loading'?'Model '+Math.round(progress*100)+'%':'Local generation'} · No live chat</span>
   <button onClick={()=>mode==='Instant'?opt.current?.showModal():reset()} disabled={busy&&mode!=='Generative'}>{mode==='Loading'?'Cancel':mode==='Instant'?'Local AI':busy?'Answer instantly':'Use Instant'}</button>
   <button onClick={()=>transcript.current?.showModal()}>Transcript ({turns.length})</button></div>
   {notice&&<p role="status">{notice}</p>}
  </div>
  <dialog ref={opt} className="story" aria-labelledby="model">
   <button aria-label="Close options" onClick={()=>opt.current?.close()}>×</button>
   <h2 id="model">Local AI</h2>
   <p>Instant searches Gaurav’s approved notes. Generative mode uses SmolLM2 to compose a reply from those same passages on this device. Neither mode sends your questions to a server.</p>
   <p>Allow roughly 250 MB for model files from Hugging Face and MLC, plus the runtime. Files may stay in your browser cache. The first reply can take 20 seconds or longer and briefly slow the animation. You can switch to the Instant answer while you wait.</p>
   {capable?<button className="action" onClick={load}>Download & enable</button>:<strong>Instant is active. This device needs WebGPU with half-precision support and enough memory for local generation.</strong>}
  </dialog>
  <dialog ref={transcript} className="story" aria-labelledby="history-title">
   <button aria-label="Close transcript" onClick={()=>transcript.current?.close()}>×</button>
   <h2 id="history-title">Table notes</h2><p>AI portrait of Gaurav Pawar · This page only</p>
   <p>{welcome}</p>
   {turns.map(({q,reply},i)=><div key={i}><strong>{q}</strong><p>{reply.text} <Source reply={reply}/></p></div>)}
   <button className="action" onClick={()=>{stop();save([]);type('');transcript.current?.close();input.current?.focus()}}>Clear conversation</button>
  </dialog>
 </main>
}
