import {MathUtils} from 'three'
import type {Shoot} from '../ui/proof'

const {smoothstep}=MathUtils
export type Pose='Idle'|'Curious'|'Focused'|'Surprised'|'Working'|'AnsweringPhone'|'ContactIdle'|'Knowing'|'Thinking'
export function director(){
  let shoot:Shoot|undefined
  let elapsed=2,wink=2,home=-.35,away=false,flash=false
  let pose=-1,navigation=0,recovery=0,music=false
  return {
    reset(){
      shoot?.cancel();shoot=undefined;elapsed=wink=2;home=9
      away=flash=false;navigation=recovery=0;pose=-1
    },
    navigate(record=false){if(!shoot){navigation=record?1.5:.92;music=record}},
    request(next:Shoot){shoot=next;elapsed=0;pose=next.index;flash=false;wink=2},
    wink(){if(!shoot && elapsed>1.2 && wink>1.1)wink=0},
    expose(canvas:HTMLCanvasElement){
      if(flash && shoot){
        const current=shoot
        flash=false
        shoot=undefined
        current.expose(canvas)
      }
    },
    frame(dt:number,frame:number,contact:boolean,call:number,looking:boolean){
      wink+=dt;elapsed+=dt;home+=dt
      navigation=Math.max(0,navigation-dt)
      recovery=Math.max(0,recovery-dt)
      if(contact||frame>16){
        wink=2;navigation=0
        if(shoot){shoot.cancel();shoot=undefined;elapsed=2}
        away=true
      }else if(away && frame<3){
        home=0;away=false;recovery=1.14
      }
      if(shoot && elapsed>=.89)flash=true
      const shot=smoothstep(elapsed,.06,.77)*(1-smoothstep(elapsed,.91,1.4))
      const salute=smoothstep(home,0,.25)*(1-smoothstep(home,.39,.95))
      const posing=shot>0
      const lid=posing && pose===0 ? Math.min(.265,Math.max(0,elapsed-.55)) : wink
      let mood:Pose
      if(contact)mood=call<.16?'Surprised':call<.78?'AnsweringPhone':'ContactIdle'
      else if(frame>168)mood='Working'
      else if(frame>19)mood='Focused'
      else if(posing)mood=pose===2?'Thinking':pose===1?'Surprised':'Knowing'
      else if(wink<.62)mood='Surprised'
      else if(navigation>0)mood=music?'Knowing':'Curious'
      else if(salute>0)mood='Knowing'
      else mood=looking?'Curious':'Idle'
      const state=contact?(call>=.8?'listening':'pickup'):posing?'portrait':frame>16?'scroll':
        navigation>0?'navigation':recovery>0?'recovery':home<1?'greeting':looking?'looking':'idle'
      return {state,mood,shot,pose,lid,salute,active:navigation>0||recovery>0||!!shoot||elapsed<1.42||wink<.92||home<1}
    }
  }
}
