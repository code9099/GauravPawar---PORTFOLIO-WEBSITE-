import {Component,lazy,Suspense,useState,useCallback,type ReactNode} from 'react'
import {useStore} from '../store'
import type {Book} from '../knowledge/catalog'
import type {Room} from './routes'
import {site} from './routes'
export type Intent='Greeting'|'Listening'|'AttentiveIdle'|'Thinking'|'Explaining'|'Curious'|'Smiling'|'Unsure'|'DrinkingCoffee'|'Goodbye'
export type StageProps={place:Exclude<Room,''|'memories'>;intent?:Intent;selected?:string;choose?:(id:string)=>void;list?:Book[];busy?:boolean;inferring?:boolean;skip?:boolean}
const World=lazy(()=>import('./World'))
class Boundary extends Component<{children:ReactNode;fail:()=>void}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){this.props.fail()}
 render(){return this.state.failed?null:this.props.children}
}
export default function Studio(props:StageProps){
 const still=useStore(s=>s.still)
 const [gl,set]=useState(()=>{
  try{const c=document.createElement('canvas').getContext('webgl2');c?.getExtension('WEBGL_lose_context')?.loseContext();return !!c}catch{return false}
 })
 const fail=useCallback(()=>set(false),[])
 return <div className="set" data-static={!gl||still} style={{backgroundImage:'url("'+site('rooms/'+props.place+(matchMedia('(max-width:850px)').matches?'-mobile':'')+'.jpg')+'")'}}>
 {!still&&gl&&<Boundary fail={fail}><Suspense fallback={null}><World {...props} fail={fail}/></Suspense></Boundary>}
 </div>
}
