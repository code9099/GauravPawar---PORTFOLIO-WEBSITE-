import {MathUtils} from 'three'
import type {Shoot} from '../ui/proof'

const {smoothstep}=MathUtils
export type Pose='Idle'|'Curious'|'Focused'|'Surprised'|'Working'|'AnsweringPhone'|'ContactIdle'|'Knowing'|'Thinking'
export function director(){
  let shoot:Shoot|undefined
  let elapsed=2,wink=2,home=9,away=false,flash=false
  let pose=-1
  return {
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
      if(contact||frame>16){
        wink=2
        if(shoot){shoot.cancel();shoot=undefined;elapsed=2}
        away=true
      }else if(away && frame<3){
        home=0;away=false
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
      else if(salute>0)mood='Knowing'
      else mood=looking?'Curious':'Idle'
      return {mood,shot,pose,lid,salute,active:!!shoot||elapsed<1.42||wink<.92||home<1}
    }
  }
}
