import * as T from 'three'
import { finish, part, surface } from './sculpt'

const params=new URLSearchParams(location.search)
export const v2=params.get('portrait')!=='classic'
const {smoothstep,clamp}=T.MathUtils
const {abs,exp,sin,cos,PI}=Math
const gaussian=(x:number,y:number)=>exp(-x*x-y*y)
export const seam=(t:number)=>-.665+.046*t*t+.021*t-.008*gaussian(t/.26,0)
export const level=(row:number)=>.0275-1.2725*cos(PI*row/110)
const radius=.31

// Build absolute poses once. Three blends these on the GPU including normals.
export function shapes(mesh:T.Mesh,keys:string[],move:(key:string,x:number,y:number,z:number,i:number)=>number[]) {
  const g=mesh.geometry, base=g.attributes.position
  const tmp=new T.BufferGeometry()
  tmp.setIndex(g.index)
  g.morphAttributes.position=[]
  g.morphAttributes.normal=[]
  for(const key of keys){
    const p=base.clone()
    p.name=key
    for(let i=0;i<p.count;i++){
      const [x,y,z]=move(key,base.getX(i),base.getY(i),base.getZ(i),i)
      p.setXYZ(i,x,y,z)
    }
    tmp.setAttribute('position',p)
    tmp.computeVertexNormals()
    g.morphAttributes.position.push(p)
    g.morphAttributes.normal.push(tmp.attributes.normal.clone())
  }
  tmp.dispose()
  mesh.updateMorphTargets()
  return (weights:Record<string,number>)=>{
    keys.forEach((key,i)=>mesh.morphTargetInfluences![i]=weights[key]??0)
  }
}

export function performer(){
  const weights:Record<string,number>={}
  const overrides=new Map<string,number>()
  if(import.meta.env.DEV) params.forEach((v,k)=>{
    if(Number.isFinite(+v)) overrides.set(k,clamp(+v,0,1))
  })
  function set(key:string,value:number){
    return weights[key]=overrides.get(key)??clamp(value,0,1)
  }
  function update(amount:number,wink:number,thought:number,alert:number){
    set('jawOpen',.135*smoothstep(amount,.5,.95)+.105*alert)
    set('mouthFunnel',.11*alert)
    set('mouthPucker',.19*thought)
    for(const side of ['Left','Right']){
      const lift=set('smile'+side,amount*(side==='Left'?.86:1))
      set('cheekSquint'+side,.68*lift)
      set('noseWrinkle'+side,(side==='Right'?.39:.12)*wink)
      set('squint'+side,.23*lift)
    }
  }
  return {weights,set,update}
}

export function articulate(mesh:T.Mesh,zone:'skin'|'lower'|'upper'|'inside'|'nose'){
  const keys=['smileLeft','smileRight','mouthPucker','mouthFunnel','jawOpen']
  if(zone==='inside'||zone==='upper') keys.pop()
  if(zone==='nose') keys.splice(0,keys.length,'noseWrinkleLeft','noseWrinkleRight')
  if(zone==='skin') keys.push('cheekSquintLeft','cheekSquintRight','noseWrinkleLeft','noseWrinkleRight')
  return shapes(mesh,keys,(key,x,y,z,i)=>{
    if(z<.2) return [x,y,z]
    const a=abs(x), t=a/radius, arc=Math.max(0,1-t*t)
    const side=smoothstep(key.endsWith('Left')?-x:x,-.09,.09)
    const cheek=side*gaussian((a-.45)/.23,(y+.265)/.135)
    const lip=gaussian(x/.36,(y+.649)/.145)
    if(key.startsWith('cheek')) return [x,y+.052*cheek,z+.029*cheek]
    if(key.startsWith('nose')){
      const w=side*gaussian((a-.117)/.098,(y+.317)/.103)
      return [x* (1+.067*w),y+.031*w,z+.018*w]
    }
    if(key==='jawOpen'){
      const lower=zone==='lower'||(zone==='skin'&&i<36*152)
      const chin=zone==='skin'?smoothstep(-y,.69,.99)*(1-smoothstep(a,.32,.8)):0
      const drop=lower?T.MathUtils.lerp(arc,.78,chin):0
      return [x,y-.117*drop,z-.03*drop]
    }
    if(key==='mouthPucker') return [x*(1-.32*lip),y+(y+.66)*.21*lip,z+.096*lip]
    if(key==='mouthFunnel'){
      const lower=zone==='lower'||(zone==='skin'&&i<36*152)
      const opening=(lower?-.047:.018)*arc*arc*lip
      return [x*(1-.46*lip),y+opening,z+.061*lip]
    }
    const corner=side*gaussian((a-.32)/.16,(y+.616)/.135)
    return [x+Math.sign(x)*.029*corner,y+.064*corner+.023*cheek,z-.025*corner+.019*cheek]
  })
}

export function interior(head:T.Group,depth:(x:number,y:number)=>number){
  function lining(teeth:boolean){
    const mat=finish(teeth?'#d2b29b':'#36101b',.83)
    const mesh=part(head,surface(40,6,(u,v)=>{
      const t=(2*u-1)*(teeth?.83:1.1),x=t*radius
      const y=seam(t)+(teeth?-.041+.069*v+.023*t*t:-.187+.245*v)
      return [x,y,depth(x,y)-(teeth?.018:.05+.046*sin(PI*v))]
    }),mat)
    return mesh
  }
  lining(true)
  return [articulate(lining(false),'inside')]
}

export function pinna(head:T.Group,s:number){
  const mat=finish('#ffffff',.76)
  mat.vertexColors=true
  part(head,surface(48,28,(u,v)=>{
    const r=sin(PI*v),h=r*sin(2*PI*u),w=r*cos(2*PI*u)
    const x=.891+.165*w*(1+.2*h)+.059*h
    const bowl=gaussian((w+.09)/.48,(h-.05)/.61)
    const rim=gaussian((r-.83)/.14,0)
    const fold=gaussian((w-.23+.34*h*h)/.175,(h-.04)/.64)
    const fork=gaussian((w-.12+.56*h)/.13,(h-.38)/.29)
    const tragus=gaussian((w+.43)/.21,(h+.16)/.23)
    const z=-.02-.054*w+cos(PI*v)*(.147-.083*bowl+.062*rim+.047*fold+.032*fork+.033*tragus)
    const tint=new T.Color('#bf704f').lerp(new T.Color('#743129'),bowl).lerp(new T.Color('#da8963'),rim*.5)
    // Turn the concha out toward the temple, away from the skull.
    return [s*(x+.69*(z+.02)),-.182+.308*h,z-.049*w,tint]
  },true,s>0),mat)
}
