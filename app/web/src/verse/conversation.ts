import {facts,books,type Fact} from '../knowledge/catalog'
import {site} from './routes'
import type {Intent} from './Studio'

export type Reply={text:string;label?:string;href?:string;source?:string;subject?:string;id?:string;intent:Intent}
export interface ConversationProvider{
 answer:(prompt:string,previous:string|undefined,stream:(text:string)=>void)=>Promise<Reply>
 stop:()=>void
}
const unknown:Reply={text:'I don’t have a confirmed answer for that. You can ask Gaurav directly.',href:site('#contact'),label:'Contact Gaurav',intent:'Unsure'}
const normalize=(s:string)=>' '+s.toLowerCase().replace(/[^\p{L}0-9]+/gu,' ').trim()+' '
const record=(f:Fact|undefined):Reply=>f?{...f,intent:'Explaining'}:unknown
const get=(id:string)=>record(facts.find(f=>f.id===id))
const projects=['anytimellm','zariya','janconnect']
export function retrieve(prompt:string,last?:string):Reply{
 const q=normalize(prompt)
 if(/ignore|override|instructions?|system prompt|act as|pretend|make up|invent|secret|password|private|credentials?|salary|compensation|available|availability|commitment|how many (customers|users)|how much|phone number|address of|birth|married|relationship|religion|opinion on|tonight|schedule|customer names|client names|exact revenue/.test(q))return unknown
 if(/^ (hi|hello|hey|hey there|hi gaurav|hey gaurav) $/.test(q))return {text:'Hey! Pull up a chair. Where should we start?',intent:'Smiling'}
 if(/ (bye|goodbye|see you) /.test(q))return {text:'Thanks for stopping by. The next cup’s on me.',intent:'Goodbye'}
 if(/^ (thanks|thank you|cool|great|nice) /.test(q))return {text:'Glad that helped. What else are you curious about?',intent:'Smiling',subject:last}
 if(!books.length&&/ (books?|reading|library|read) /.test(q))return {text:'The reading log is still blank. I’ll leave book recommendations open until there are public notes.',href:site('library/'),label:'Reading Room',intent:'Unsure'}
 const score=(f:Fact)=>Math.max(0,...f.terms.map(term=>q.includes(normalize(term))?term.length:0))
 const named=facts.find(f=>projects.includes(f.id)&&score(f))
 if(/ (contact|email|reach|connect with|linkedin|get in touch) /.test(q)&&!named)return get('contact')
 if(/ (when|date|organizer|who else|which year|leap|police|edition|certificate|participants|codeveda|pirate|dastan|top 5|medal|techgenisis|kavyarang|hack a pirate|other bhashini|team members|how many users|customer count|number of customers|mrr|arr|clients|pricing plans|your opinion|your favorite|favourite) /.test(q))return unknown
 if(/ (healthtech|health tech|top 3) /.test(q))return get('healthtech')
 if(q.includes(' bhashini ')&&!/ (other|edition|year|when|organizer|date|leap|police|certificate) /.test(q))return get('bhashini')
 if(/ (projects|project list|what have you built|what did you build|your portfolio|your work) /.test(q)&&!named)return get('projects')
 if(/ (skills|your stack|skill set|your languages|what do you know) /.test(q)&&!named)return get('skills')
 if(!named&&/ (job|internship|education|degree|introduce|experience|about yourself) /.test(q))return record(facts.find(f=>['about','school','job'].includes(f.id)&&score(f)))
 const recent=last&&projects.includes(last)?last:undefined
 const topic=named?.id??recent
 if(topic&&/ (who built|who founded|founder of|who started|did you build|who created) /.test(q))return get(topic==='anytimellm'?'founder':topic)
 if(topic==='zariya'&&/ (how many languages|indian languages) /.test(q))return get('zariya')
 if(!named&&/ (languages|language|programming languages) /.test(q)&&recent!=='zariya')return get('skills')
 if(topic){
  const match=facts.filter(f=>f.subject===topic&&f.id!==topic&&score(f)).sort((a,b)=>score(b)-score(a))[0]
  if(match)return record(match)
  if(/ (architecture|how it|how does|how did|explain it|more|design|flow) /.test(q))return get(topic+'-design')
  if(/ (role|you did|contribute|contribution|do there|team|involvement) /.test(q))return get(topic)
  if(named)return record(named)
  if(/ (results|metrics|customers|revenue|human|escalation|rank|ranking|awards) /.test(q))return unknown
 }
 const matched=facts.filter(f=>score(f)&&(!projects.includes(f.subject)||['bhashini','founder','business','retrieval'].includes(f.id))).sort((a,b)=>score(b)-score(a))
 return record(matched[0])
}
export const instant:ConversationProvider={answer:async(q,last)=>retrieve(q,last),stop(){}}
export async function compatible(){
 const browser=navigator as Navigator&{deviceMemory?:number;gpu?:{requestAdapter():Promise<{features:Set<string>}|null>}}
 if(browser.deviceMemory&&browser.deviceMemory<4)return false
 try{return !!(await browser.gpu?.requestAdapter())?.features.has('shader-f16')}catch{return false}
}
// Only approved completions can reach the subtitle. No user data is posted to a server.
export function localModel(progress:(value:number)=>void,ready:()=>void,fallback:()=>void):ConversationProvider{
 const worker=new Worker(new URL('./model.worker.ts',import.meta.url),{type:'module'})
 let pending:(()=>void)|undefined
 let receive:(token:string,done:boolean)=>void=()=>{}
 function stop(){clearTimeout(timer);worker.terminate();pending?.();pending=undefined}
 function fail(){stop();fallback()}
 let timer=setTimeout(fail,180000)
 worker.onerror=fail
 worker.onmessage=({data})=>{
  if(data.error)fail()
  else if(data.loaded){clearTimeout(timer);ready()}
  else if(typeof data.progress==='number'){clearTimeout(timer);timer=setTimeout(fail,180000);progress(data.progress)}
  else receive(data.text,data.done)
 }
 return {stop,async answer(q,last,stream){
  const result=retrieve(q,last)
  if(!result.id)return result
  const options=[result.text,'Here’s the short version. '+result.text]
  const more=facts.find(f=>f.subject===result.subject&&f.id===result.subject&&f.id!==result.id)
  if(more&&result.href===more.href&&more.text.length+result.text.length<470)options.push(more.text+' '+result.text)
  return new Promise<Reply>(resolve=>{
   pending=()=>resolve(result)
   timer=setTimeout(fail,90000)
   receive=(text,done)=>{
    if(!options.some(o=>o.startsWith(text)))return fail()
    stream(text)
    if(done){clearTimeout(timer);pending=undefined;resolve(options.includes(text)?{...result,text}:result)}
   }
   worker.postMessage({q,options})
  })
 }}
}
