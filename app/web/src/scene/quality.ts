// Budget only consecutive requested frames. Continuous camera work is
// measured separately from the intentional low-frequency idle portrait.
export function qualityWindow(){
  let count=0,elapsed=0,stable=0,cooldown=0
  return (delta:number,moving:boolean,current:number,min:number,max:number,economy:boolean,locked:boolean)=>{
    cooldown=Math.max(0,cooldown-delta)
    if(!moving||delta>.35){
      count=elapsed=0
      return
    }
    elapsed+=delta
    if(++count<(economy?20:12))return
    const fps=count/elapsed
    stable=fps>57?stable+elapsed:0
    count=elapsed=0
    if(fps<42){
      // Sacrifice samples quickly, then wait out a burst before recovering.
      cooldown=5
      return {dpr:Math.max(min,current-.2),economy:true}
    }
    if(stable<2.6||locked||cooldown>0)return
    if(current<max){
      stable=0
      cooldown=2.8
      return {dpr:Math.min(max,current+.1),economy}
    }
    if(economy&&stable>6.5){
      stable=0
      cooldown=12
      return {dpr:current,economy:false}
    }
  }
}
