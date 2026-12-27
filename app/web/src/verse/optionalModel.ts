// Experimental provider. Keep outside the public café dependency graph.
import {facts} from '../knowledge/catalog'
import {retrieve,type Reply,type ConversationProvider} from './conversation'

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
