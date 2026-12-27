import {useState} from 'react'
import {site} from './routes'
import Place from './Place'
import {coffee} from './coffee'
import {retrieve,type Reply} from './conversation'
import {profile} from '../data/profile'
import {caseURL} from '../knowledge/catalog'
import {resume} from '../knowledge/resume'
import {isStill} from '../store'
import {usePlayer,toggle} from '../music/player'
function Deck(){
 const {status}=usePlayer()
 const on=status==='playing',cued=on||status==='paused'
 return <><h2>The record player</h2>
 <p role="status">{on?'Playing from Spotify. The room has turned itself down.':status==='paused'?'Paused, with the needle up.':'Nothing on the platter yet. Pick a sleeve from the crate.'}</p>
 <a href="#on-repeat">Flip through the records</a>{cued&&<button onClick={toggle}>{on?'Lift the needle':'Drop the needle'}</button>}</>
}
const prompts=['What are you currently building?','Tell me about AnytimeLLM.','What was your role in Zariya?','What kind of engineer are you?','What have you learned from your internships?','What music do you listen to?','What do you do outside technology?','Why should I hire you?','Tell me about your achievements.','What are you reading?']
export default function Cafe(){
 const [turns,save]=useState<{q:string;r:Reply}[]>([])
 const [text,type]=useState('')
 const [follow,change]=useState(()=>!isStill())
 const recent=turns.slice().reverse().find(t=>t.r.subject&&['zariya','anytimellm','janconnect'].includes(t.r.subject))
 const last=turns.at(-1)
 function ask(q:string){
  if(!q.trim())return
  const context=/\b(it|that project|its|there|that one)\b/i.test(q)?recent?.r.subject:last?.r.subject
  const question=q.replace(/tech stack|tooling|technologies used|built with/gi,'stack').replace(/under the hood|put together/gi,'architecture')
  const r=retrieve(question,context)
  if(r.intent==='Goodbye')r.text='Thanks for stopping by. Your receipt has the links to take with you.'
  save([...turns,{q,r}]);type('')
 }
 const subject=last?.r.subject??''
 const focus=['anytimellm','zariya','janconnect','projects','skills'].includes(subject)?'Laptop':['job','school','about'].includes(subject)?'Notebook':subject==='contact'?'Receipt':''
 return <Place focus={follow?focus:''} design={coffee} title="A table for two" items={['Conversation','Record player','Notebook','Laptop','Receipt','Cup','Window']}>{(key,choose)=>key==='Record player'?<Deck/>:<>
 <h2>{key==='Conversation'?'Coffee’s on me.':key}</h2>
 {key==='Notebook'?<><strong>{profile.name} · {profile.headline}</strong><p>{profile.intro}</p><p>{profile.degree} · {profile.school}</p><p>AI transformation internship · {profile.organization}</p><p>{retrieve('skills').text}</p></>:
 key==='Laptop'?profile.projects.map(p=><a key={p.slug} href={caseURL(p.slug)}>{p.title} ↗</a>):
 key==='Receipt'?<><p>Gaurav Pawar · Table 02</p>
 <section className="takeaway">
 <a {...resume}>Download résumé · text</a>
 <a href={site('review/')}>Professional review</a>
 <a href={site('work/')}>Explore projects</a><a href={'mailto:'+profile.email}>{profile.email}</a><a href={profile.github}>GitHub</a><a href={profile.linkedin}>LinkedIn</a><a href={site('')}>Homepage</a></section></>:
 key==='Window'?<p>A rainy evening by the window.</p>:key==='Cup'?<p>Take a moment by the window. Turn on Rain sound for the room ambience.</p>:<>
 <small>Automated portfolio companion · Searches approved notes locally · Gaurav isn’t live</small>
 <div role="status" key={turns.length}>{last&&<><p><b>{last.q}</b></p><p>{last.r.text}</p>{last.r.href&&<a href={last.r.href}>{last.r.label} ↗</a>}</>}</div>
 {last?.r.intent==='Goodbye'&&<button onClick={()=>choose('Receipt')}>Take your receipt →</button>}
 {last&&focus&&<button onClick={()=>choose(focus)}>Open {focus.toLowerCase()} →</button>}
 <form onSubmit={e=>{e.preventDefault();ask(text)}}><input aria-label="Ask Gaurav" placeholder="What are you curious about?" value={text} onChange={e=>type(e.target.value)}/><button>Ask</button></form>
 {last&&['anytimellm','zariya','janconnect'].includes(last.r.subject??'')&&['What stack?','How does it work?'].map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}
 <label className="follow"><input type="checkbox" checked={follow} onChange={e=>change(e.target.checked)}/> Follow the conversation with the camera</label>
 <details><summary>Conversation starters</summary>{prompts.slice(0,8).map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}</details>
 <details><summary>Table notes ({turns.length})</summary>{turns.map(({q,r},i)=><p key={i}><b>{q}</b> {r.text}</p>)}</details></>}
 </>}</Place>
}
