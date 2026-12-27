import { plate } from './proofLayer'
import { v2, performer, level, seam, articulate, interior, pinna } from './facial'
import * as T from 'three'
import { finish, line, oval, part, surface } from './sculpt'
import { makeEye } from './eyes'
import type { V3 } from '../data/focusPoints'

const { sin, cos, pow, PI, abs, exp, sqrt } = Math
const { lerp, smoothstep } = T.MathUtils
const bell = (x:number,y:number) => exp(-x*x-y*y)

// Horizontal sections of the head [height, half width, depth, center]. Sample
// the same function for the lips, brows and lids so they hug the cheeks in profile.
const sections = [
  [-1.245,.002,.002,.35],[-1.215,.232,.27,.35],[-1.134,.411,.476,.311],
  [-.987,.608,.626,.188],[-.817,.716,.695,.128],[-.59,.775,.756,.078],
  [-.36,.844,.81,.047],[-.19,.866,.854,.006],[.12,.842,.887,-.013],
  [.43,.851,.891,-.017],[.75,.84,.873,-.042],[1.03,.69,.75,-.045],
  [1.2,.422,.49,-.061],[1.3,.002,.002,-.07],
]
function slice(y:number) {
  let i=0
  while (i < sections.length-2 && sections[i+1][0]<y) i++
  const a = sections[Math.max(i-1,0)], b=sections[i], c=sections[i+1], d=sections[Math.min(i+2,sections.length-1)]
  const width=c[0]-b[0], t=(y-b[0])/width
  function value(j:number) {
    const p = (c[j]-a[j])*width/(c[0]-a[0])
    const q = (d[j]-b[j])*width/(d[0]-b[0])
    return lerp(b[j],c[j],t*t*(3-2*t)) + t*(1-t)*(p*(1-t)-q*t)
  }
  return [value(1),value(2),value(3)]
}

function faceZ(x:number,y:number, section=slice(y)) {
  const [w,d,z] = section, r = x/w, ax = abs(x)
  const base = z + d * sqrt(Math.max(0,1-r*r)) * (1 + .22*r*r)
  const brow = .051*bell((ax-.34)/.30,(y-.225)/.126)
  const socket = -.058*bell((ax-.345)/.242,(y-.009)/.145)+.014*bell((ax-.39)/.21,(y+.117)/.059)
  const cheek = (.051+.009*x)*bell((ax-.49)/.307,(y+.249+.023*x)/.226)
    -.014*bell((ax-.567)/.187,(y+.574)/.198)
  const nose = .146*bell(x/.112,(y+.175)/.379) + .164*bell(x/.137,(y+.341)/.126)
    + .073*bell((ax-.124)/.073,(y+.39)/.079) - .04*bell(x/.153,(y+.49)/.056)
  const mouth = .008*bell((ax-.047)/.026,(y+.543)/.097) + .048*bell(x/.316,(y+.678)/.156) - .014*bell((ax-.289)/.075,(y+.605)/.073)
  const jaw = .067*bell(x/.336,(y+1.014)/.168) - .037*bell(x/.178,(y+.818)/.07)
  const contour=v2?.009*bell((ax-.47)/.26,(y+.29)/.19)-.022*bell((ax-.097)/.051,(y+.43)/.032):0
  return base + contour + (brow+socket+cheek+nose+mouth+jaw)*(1-smoothstep(ax,.71,.83))
}

// Share the linearized palette across vertices. Only the output is mutable.
const complexionColors = {
  skin:new T.Color('#bd805d'),
  pink:new T.Color('#c65543'),
  bounce:new T.Color('#edab87'),
  beard:new T.Color('#2c2524'),
  warm:new T.Color('#b36a4c'),
  side:new T.Color('#ae6548'),
}
function complexion(x:number,y:number) {
  const ax=abs(x)
  const color = complexionColors.skin.clone()
  const pink = (.32+.06*x)*bell((ax-.5)/.244,(y+.32)/.172) + .53*bell(ax/.151,(y+.388)/.127)
  color.lerp(complexionColors.pink,pink)
  const bounce=.23*bell((ax-.46)/.235,(y+.19)/.095)+.14*bell(ax/.096,(y+.2)/.29)
  color.lerp(complexionColors.bounce,bounce)
  const beardEdge = hairline(ax)
  const beard = (1-smoothstep(y,beardEdge-.13,beardEdge+.06)) * (.56+.31*smoothstep(-y,.755,1.12))
  const moustache= .48*bell((ax-.168)/.163,(y+.543+.11*ax)/.048)
  color.lerp(complexionColors.beard,beard+moustache)
  const shadow = .24*bell((ax-.345)/.275,(y-.057)/.178) + .23*bell(ax/.211,(y+.459)/.065)
    + .22*bell(ax/.226,(y+.813)/.069) + .13*bell(ax/.29,(y+.562)/.063)
  const temple=bell((ax-.736)/.142,(y-.035)/.43)
  const warmth=bell((ax-.54)/.32,(y+.305)/.26)
  return color.lerp(complexionColors.warm,warmth*.105).multiplyScalar(1-shadow-.123*temple)
}

const hairline=(x:number)=>-.807+pow(x/.808,3.2)*.76+.058*bell(x/.10,0)
function stubble() {
  // Paint once in the lower half of the face's UVs to avoid geometry for
  // individual hairs. Keep the cheeks, mouth and back of the head clear.
  const c=document.createElement('canvas')
  c.width=1536; c.height=768
  const brush=c.getContext('2d')!
  brush.fillStyle='white'; brush.fillRect(0,0,c.width,c.height)
  let seed=2263
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  // Faint grouped freckles on the cheeks, fixed in skin UV space.
  for(let j=0;j<380;j++) {
    const y=-.245+(rand()+rand()-1)*.153
    const theta=(j%2?1:-1)*(.30+.65*rand())
    brush.fillStyle='rgba(98,53,28,'+(.05+.22*rand())+')'
    brush.beginPath()
    brush.arc((.5+theta/(2*PI))*c.width,Math.acos((y-.0275)/1.2725)/PI*c.height,.37+rand()*1.21,0,2*PI)
    brush.fill()
  }
  for(let j=0;j<12800;j++) {
    const y=-1.24+rand()*1.13, theta=(rand()-.5)*3.58
    const ax=abs(slice(y)[0]*sin(theta))
    const t=abs(theta)
    const lower=1-smoothstep(y,hairline(ax)-.09,hairline(ax)+.04)
    const upper=bell((ax-.13)/.192,(y+.542+.47*ax*ax/.50)/.047)
    const a=(lower*.79+upper*.9)*(1-smoothstep(t,1.22,1.78))
    if(a<.03) continue
    const px=(.5+theta/(2*PI))*c.width, py=Math.acos((y-.0275)/1.2725)/PI*c.height
    brush.strokeStyle='rgba(22,12,31,'+a*(.29+.71*rand())+')'
    brush.lineWidth=.58+.88*rand()
    brush.beginPath(); brush.moveTo(px,py)
    brush.lineTo(px+Math.sign(theta)*(upper>lower?1.5:-1)*(1+rand()),py+1.1+rand()*2)
    brush.stroke()
  }
  return new T.CanvasTexture(c)
}

export function face(head:T.Group) {
  const skin=finish('#ffffff',.71)
  plate(skin,true)
  skin.vertexColors=true
  skin.map=stubble()
  // Seeded, mipmapped microrelief keeps the pores stable at portrait scale.
  const pores=new Uint8Array(128*128)
  let seed=73
  for(let i=0;i<pores.length;i++){
    seed=seed*16807%2147483647
    pores[i]=Math.round(130+70*seed/2147483647)
  }
  const grain=new T.DataTexture(pores,128,128,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.repeat.set(7,4);grain.magFilter=T.LinearFilter
  grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter
  grain.needsUpdate=true
  skin.bumpMap=grain;skin.bumpScale=.009
  // All vertices on a latitude share one undeformed cross-section.
  const rows=v2?111:110
  const latitudes=Array.from({length:rows+1},(_,j)=>{
    const raw=v2?level(j>35?j-1:j):lerp(-1.245,1.3,.5-.5*cos(PI*(j/rows)))
    return {raw,base:slice(raw)}
  })
  const geometry=surface(152,rows,(u,v)=>{
    const theta=(u-.5)*PI*2
    const {raw,base}=latitudes[Math.round(rows*v)]
    const t=T.MathUtils.clamp(base[0]*sin(theta)/.31,-1,1)
    const y=raw+(v2&&cos(theta)>0?(seam(t)-level(35))*bell((raw-level(35))/.181,0)*(1-smoothstep(abs(theta),.43,.82)):0)
    const section=y===raw?base:slice(y)
    const x=base[0]*sin(theta)
    const z=cos(theta)>0 ? faceZ(x,y,section) : section[2]+section[1]*cos(theta)
    const tone=complexion(x,y)
    if(cos(theta)<0) tone.lerp(complexionColors.side,smoothstep(-cos(theta),0,.45))
    return [x,y,z,tone]
  },true)
  if(v2){
    // Duplicate the lip boundary and remove the zero-area bridge.
    const boundary=36*152
    const indices=Array.from(geometry.index!.array).filter((_,i)=>Math.floor(i/(152*6))!==35)
    // Weld both rows outside the aperture, including the corners.
    geometry.setIndex(indices.map(i=>i>=boundary && i<boundary+152 && Math.abs(i-boundary-76)>=10?i-152:i))
    geometry.computeVertexNormals()
  }
  const skull=part(head,geometry,skin)
  const actor=v2?performer():undefined
  const drivers=v2?[articulate(skull,'skin'),...interior(head,faceZ)]:[]
  const eyes:ReturnType<typeof makeEye>[]=[]
  const brown=finish('#401d20')
  const fold=finish('#90462f'), lip=finish('#844535',.66), salmon=finish('#a95c48',.54)
  const skinMid=finish('#b96b4b'), skinLight=finish('#cb805c')
  const curve = (s:number,pts:number[][]):V3[] => pts.map(([x,y,d])=>[s*x,y,faceZ(x,y)+d])

  for(const s of [-1,1]) {
    if(v2) pinna(head,s)
    else {
    oval(head,skinMid,[s*.879,-.182,-.016],[.177,.31,.134]).rotation.z=-s*.24
    oval(head,fold,[s*.929,-.154,.076],[.089,.205,.069]).rotation.z=-s*.26
    line(head,skinLight,[[s*.95,-.307,.118],[s*.973,-.13,.149],[s*.942,-.028,.146],
      [s*.899,-.029,.146],[s*.88,-.146,.16],[s*.889,-.233,.134]],.027,.4)
    }
    oval(head,skinMid,[s*.869,-.236,.121],[.043,.064,.048])

    eyes.push(makeEye(head,s,faceZ,actor))
    if(v2) {
      const nostril=part(head,surface(24,6,(u,v)=>{
        const x=.099+.039*v*cos(2*PI*u),y=-.428+.21*(x-.099)+.011*v*sin(2*PI*u)
        return [s*x,y,faceZ(x,y)+.004]
      },true,s>0),brown)
      drivers.push(articulate(nostril,'nose'))
    } else line(head,brown,curve(s,[[.051,-.435,.005],[.087,-.428,.009],[.118,-.418,.008],[.147,-.425,.003]]),.009,.53)
    line(head,fold,curve(s,[[.133,-.441,.003],[.165,-.413,.004],[.163,-.383,.001]]),.003,.5)
  }
  const smile=v2?seam:(t:number)=>-.665+.046*t*t+.021*t-.008*bell(t/.26,0)
  const lips:T.Mesh[]=[]
  for(const top of [false,true]) {
    const lipMesh=surface(48,8,(u,v)=>{
      const t=2*u-1, x=t*.31, arc=1-t*t
      const depth=top ? .034+.019*bell((abs(t)-.29)/.21,0) : -.062
      const y=smile(t)+depth*arc*v
      return [x,y,faceZ(x,y)+.004+arc*(.022*(1-v)+(top?.017:.022)*sin(PI*v))]
    },false,!top)
    lips.push(part(head,lipMesh,top?lip:salmon))
  }
  if(actor){
    drivers.push(articulate(lips[0],'lower'),articulate(lips[1],'upper'))
    const edge=line(head,brown,Array.from({length:33},(_,i)=>{
      const t=i/16-1,x=.31*t,y=seam(t)
      return [x,y,faceZ(x,y)+.005+.023*(1-t*t)]
    }),.007,.3)
    drivers.push(articulate(edge,'upper'))
    return {eyes,expression:(amount:number,wink:number,thought:number,alert:number)=>{
      actor.update(amount,wink,thought,alert)
      for(const drive of drivers) drive(actor.weights)
    }}
  }
  lips.push(line(head,brown,Array.from({length:25},(_,i)=>{
    const t=i/12-1,x=.312*t,y=smile(t)
    return [x,y,faceZ(x,y)+.008+.027*(1-t*t)]
  }),.01,.24))
  // Share the corner displacement across both lips and their seam.
  for(const lipMesh of lips) {
    const g=lipMesh.geometry, pos=g.attributes.position
    const lifted=pos.clone()
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i),y=pos.getY(i),t=x/.31
      const nx=x*1.034,ny=y+t*t*(.062-.017*t)
      lifted.setXYZ(i,nx,ny,pos.getZ(i)+faceZ(nx,ny)-faceZ(x,y))
    }
    g.morphAttributes.position=[lifted]
    lipMesh.updateMorphTargets()
  }
  const expression=(amount:number)=>{
    for(const mesh of lips) mesh.morphTargetInfluences![0]=amount
  }
  return {eyes,expression}
}
