import * as T from 'three'
import type { V3 } from '../data/focusPoints'
import { finish, form, line, oval, part, surface } from './sculpt'
import { tailor, twill } from './tailoring'
import { hair } from './hair'
import { contactRig } from './contact'
import { signalToStar } from './signal'
import { performanceRig } from './performance'
import { face } from './face'

const {sin,cos,PI,abs,sign} = Math
const squircle = (x:number) => sign(x) * abs(x)**.755

function glasses(head:T.Group, gold:T.Material) {
  const acetate = finish('#241927',.18,.26)
  const lens = new T.MeshStandardMaterial({
    color:'#94bcfa',transparent:true,opacity:.045,depthWrite:false,roughness:.145,
  })
  const reflection = new T.MeshBasicMaterial({
    color:'#ffe3c1',transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide,
  })
  for(const s of [-1,1]) {
    function rim(a:number,r=1):V3 {
      const y = squircle(sin(a))*r, x = squircle(cos(a))*r
      return [s*(.379+.304*x*(1+.108*y)),y*.197+.016*x-.004,.979-.094*x-.013*r*r]
    }
    const arc = (a:number,b:number,n:number) => Array.from({length:n},(_,i)=>rim(a+(b-a)*i/(n-1)))
    line(head,gold,arc(0,2*PI*63/64,64),.0095,0,true).castShadow=false
    line(head,acetate,arc(-.18,PI+.33,45),.017,.18).castShadow=false
    const glass = part(head,surface(48,8,(u,v)=>rim(u*PI*2,1-v*.999),true,s<0),lens)
    glass.castShadow=glass.receiveShadow=false
    part(head,surface(18,2,(u,v)=>{
      const [x,y,z]=rim(.41+u*1.14,.837+v*.043*sin(PI*u))
      return [x,y,z+.003]
    }),reflection).castShadow=false
    line(head,gold,[[s*.679,.071,.882],[s*.779,.081,.861],[s*.83,.068,.618],
      [s*.895,.048,.232],[s*.923,.035,-.093]],.014)
    line(head,acetate,[[s*.89,.051,.272],[s*.925,.042,.048],[s*.931,.004,-.094],[s*.908,-.158,-.208]],.024)
    const hinge=oval(head,acetate,[s*.69,.073,.872],[.057,.024,.02])
    hinge.rotation.y=s*.21
    line(head,gold,arc(.26,PI-.19,32).map(([x,y,z])=>[x,y+.009,z+.014]),.0032,.28).castShadow=false
    line(head,acetate,[[s*.751,.083,.86],[s*.78,.083,.852],[s*.799,.077,.786]],.019)
    oval(head,gold,[s*.785,.083,.839],[.023,.022,.007]).rotation.y=s*.24
    for(const d of [-.015,.015]) oval(head,gold,[s*(.691+d),.073,.893-s*d*.1],[.007,.007,.005])
    line(head,gold,[[s*.398,.194,.966],[s*.55,.183,.924],[s*.654,.141,.895],[s*.692,.076,.874]],.004,.3)
    line(head,gold,[[s*.098,-.068,1.058],[s*.107,-.087,1.003],[s*.092,-.125,.95]],.006)
    oval(head,lens,[s*.096,-.122,.968],[.024,.048,.023]).castShadow=false
  }
  line(head,gold,[[-.073,.035,1.059],[-.048,.067,1.077],[0,.078,1.086],[.048,.067,1.077],[.073,.035,1.059]],.0125)
}

function jacket(root:T.Group, gold:T.Material) {
  const neck = finish('#9a553a'), knit=finish('#14121e',.85)
  const wool=finish('#282c46',.78), lapel=finish('#343953',.69), edge=finish('#40415a',.76)
  wool.map=lapel.map=twill()
  form(root,neck,[[.654,-2.035,.51],[.502,-1.606,.48],[.428,-1.25,.45],[.496,-.815,.516]],-.05)
  form(root,knit,[[1.85,-4.3,.886],[1.566,-2.615,.781],[1.097,-2.112,.65],[.596,-1.884,.552],
    [.529,-1.631,.505],[.516,-1.496,.493],[.46,-1.477,.459]],-.028)
  form(root,knit,[[.536,-1.864,.519],[.585,-1.769,.557],[.552,-1.583,.537],[.534,-1.475,.518],[.48,-1.468,.48]],-.026)
  const cord=finish('#282637',.94)
  part(root,surface(156,10,(u,v)=>{
    const a=u*PI*2
    const r=.556+.011*cos(78*a)+.034*sin(PI*v)-.025*v
    return [r*sin(a),-1.849+.354*v+.037*sin(a+.85),r*cos(a)-.051]
  },true),cord)
  // Each side is a continuous fabric panel. The front unzips from the
  // sternum and opens around the knit. Collar trim and insignia use this UV.
  const cloth=new T.CatmullRomCurve3([
    [2.25,-4.54,1.03],[2.145,-2.905,.945],[1.949,-2.49,.856],[1.67,-2.261,.776],
    [1.11,-2.085,.734],[.817,-1.93,.715],[.744,-1.73,.708],[.73,-1.50,.657],[.736,-1.455,.644]
  ].map(p=>new T.Vector3(...p)))
  const panel=(s:number,u:number,v:number,offset=0):V3=>{
    const r=cloth.getPoint(v)
    const open=T.MathUtils.smoothstep(v,.29,1)
    const a=.67*open+(PI-.67*open)*u
    const crease=.045*sin(a*8+2*v)*sin(a)*Math.max(0,1-v*1.5)
    return [s*(r.x+offset+crease)*sin(a),
      r.y-.17*(1-u)**7*open,(r.z+offset+crease)*cos(a)-.055]
  }
  const lengths=cloth.getLengths(200)
  for(const s of [-1,1]){
    for(const collar of [false,true]){
      const piece=part(root,surface(56,collar?14:32,(u,v)=>{
        const t=collar?.625+.375*v:.625*v
        const j=Math.min(199,Math.floor(t*200))
        const along=T.MathUtils.lerp(lengths[j],lengths[j+1],t*200-j)
        const seam=.18*Math.exp(-Math.abs(t-.625)*90)+.22*Math.exp(-u*150)
        const tone=new T.Color().setScalar(1-seam)
        return [...panel(s,u,t),tone,u*(collar?4:6.5),along*1.58]
      },false,s<0),collar?lapel:wool)
      piece.material.side=T.DoubleSide
      piece.material.vertexColors=true
    }
    const seam=(path:(t:number)=>V3)=>Array.from({length:41},(_,i)=>path(i/40))
    line(root,edge,seam(t=>panel(s,t,1)),.019)
    line(root,edge,seam(t=>panel(s,0,t,.003)),.025)
    line(root,knit,seam(t=>panel(s,t,.625)),.009)
    line(root,knit,seam(t=>panel(s,.305-.035*t,.11+t*.315,.003)),.012,.2)
  }
  line(root,knit,[[0,-4.53,.992],[0,-2.92,.912],[0,-2.49,.818]],.022)
  tailor(root,panel)
  // Enamel navigation star on the high collar.
  const star=new T.Shape()
  star.moveTo(0,.118)
  star.quadraticCurveTo(.012,.016,.094,0)
  star.quadraticCurveTo(.012,-.016,0,-.118)
  star.quadraticCurveTo(-.012,-.016,-.094,0)
  star.quadraticCurveTo(-.012,.016,0,.118)
  const u=.172, v=.478
  const point=(du:number,dv:number)=>new T.Vector3(...panel(1,u+du,v+dv))
  const right=point(.001,0).sub(point(-.001,0))
  const up=point(0,.001).sub(point(0,-.001))
  const normal=right.cross(up).normalize()
  const brooch=part(root,new T.ExtrudeGeometry(star,{depth:.014,bevelThickness:.003,bevelSize:.004,bevelSegments:2}),
    gold,point(0,0).addScaledVector(normal,.049).toArray())
  brooch.name='PoleStar'
  // Faceted enamel, with a raised gold border and two chamfered orbits.
  const inlay=finish('#f9cb84',.3,.28)
  inlay.emissive.set('#de9848')
  const inset=part(brooch,new T.ShapeGeometry(star),inlay,[0,0,.018])
  inset.scale.set(.73,.73,1)
  const path=(radius:number,width:number,yScale:number,tilt:number)=>{
    const band=part(brooch,new T.TorusGeometry(radius,width,6,64),gold,[0,0,-.002])
    band.scale.y=yScale
    band.rotation.z=tilt
  }
  path(.142,.006,1,0)
  path(.192,.0044,.34,.32)
  oval(brooch,inlay,[-.181,-.061,0],[.013,.013,.013])
  brooch.lookAt(brooch.position.clone().add(normal))
  brooch.rotateZ(-.12)
  return {brooch,inlay}
}

export function sculpt() {
  const root=new T.Group(), head = new T.Group()
  head.name='Portrait'
  const pivot=new T.Group(), coat=new T.Group()
  pivot.position.y=-.75
  head.position.y=.75
  pivot.add(head)
  root.add(pivot,coat)
  const gold=finish('#f7ba69',.28,.48)
  gold.emissive.set('#663208')
  const {eyes,expression}=face(head)
  const wind=hair(head)
  glasses(head,gold)
  const {brooch,inlay}=jacket(coat,gold)
  const signal=signalToStar(root,head,brooch,inlay)
  const contact=contactRig(root,pivot)
  return {scene:root,contact,animate:performanceRig(pivot,coat,eyes,wind,signal,expression)}
}
