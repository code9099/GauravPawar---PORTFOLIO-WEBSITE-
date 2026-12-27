import { plate } from './proofLayer'
import { v2 } from './facial'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { V3 } from '../data/focusPoints'
import { finish, form, line, oval, part, surface } from './sculpt'
import { tailor, twill } from './tailoring'
import { hair } from './hair'
import { contactRig } from './contact'
import { threadTrace } from './signal'
import { monogram } from './embroidery'
import { performanceRig } from './performance'
import { face } from './face'

const {sin,cos,PI,abs,sign} = Math
const squircle = (x:number) => sign(x) * abs(x)**.755

function glasses(head:T.Group, silver:T.Material) {
  const acetate = finish('#aca49b',.24,.12)
  const lens = new T.MeshStandardMaterial({
    color:'#9faeb5',transparent:true,opacity:.048,depthWrite:false,roughness:.25,
  })
  const reflection = new T.MeshBasicMaterial({
    color:'#e8efeb',transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,
  })
  for(const s of [-1,1]) {
    function rim(a:number,r=1):V3 {
      const y = squircle(sin(a))*r, x = squircle(cos(a))*r
      return [s*(.379+.304*x*(1+.108*y)),y*.229+.019*x-.004,.979-.094*x-.013*r*r]
    }
    const arc = (a:number,b:number,n:number) => Array.from({length:n},(_,i)=>rim(a+(b-a)*i/(n-1)))
    line(head,silver,arc(0,2*PI*63/64,64),.012,0,true).castShadow=false
    line(head,acetate,arc(-.18,PI+.33,45),.031,.14).castShadow=false
    const glass = part(head,surface(48,8,(u,v)=>rim(u*PI*2,1-v*.999),true,s<0),lens)
    glass.castShadow=glass.receiveShadow=false
    part(head,surface(18,2,(u,v)=>{
      const [x,y,z]=rim(.41+u*1.14,.837+v*.043*sin(PI*u))
      return [x,y,z+.003]
    }),reflection).castShadow=false
    line(head,silver,[[s*.679,.071,.882],[s*.779,.081,.861],[s*.83,.068,.618],
      [s*.895,.048,.232],[s*.923,.035,-.093]],.017)
    line(head,acetate,[[s*.89,.051,.272],[s*.925,.042,.048],[s*.931,.004,-.094],[s*.908,-.158,-.208]],.024)
    const hinge=oval(head,acetate,[s*.69,.073,.872],[.057,.024,.02])
    hinge.rotation.y=s*.21
    line(head,silver,arc(.26,PI-.19,32).map(([x,y,z])=>[x,y+.009,z+.014]),.0032,.28).castShadow=false
    line(head,acetate,[[s*.751,.083,.86],[s*.78,.083,.852],[s*.799,.077,.786]],.019)
    oval(head,silver,[s*.785,.083,.839],[.023,.022,.007]).rotation.y=s*.24
    for(const d of [-.015,.015]) oval(head,silver,[s*(.691+d),.073,.893-s*d*.1],[.007,.007,.005])
    line(head,silver,[[s*.398,.194,.966],[s*.55,.183,.924],[s*.654,.141,.895],[s*.692,.076,.874]],.004,.3)
    line(head,silver,[[s*.098,-.068,1.058],[s*.107,-.087,1.003],[s*.092,-.125,.95]],.006)
    oval(head,lens,[s*.096,-.122,.968],[.024,.048,.023]).castShadow=false
  }
  line(head,silver,[[-.073,.035,1.059],[-.048,.067,1.077],[0,.078,1.086],[.048,.067,1.077],[.073,.035,1.059]],.016)
}

function jacket(root:T.Group) {
  const neck = finish('#9a553a'), knit=finish('#16232b',.85)
  const coat='#ffce48'
  const wool=finish(coat,.93),lapel=finish(coat,.9),edge=finish(coat,.89)
  plate(wool,false);plate(lapel,false)
  wool.map=lapel.map=twill()
  form(root,neck,[[.702,-2.035,.51],[.612,-1.78,.5],[v2?.548:.502,-1.606,.48],[v2?.486:.461,-1.31,.474],[.512,-1.09,.497],[.544,-.815,.548]],-.05)
  form(root,knit,[[1.85,-4.3,.886],[1.566,-2.615,.781],[1.097,-2.112,.65],[.596,-1.884,.552],
    [.529,-1.631,.505],[.516,-1.496,.493],[.46,-1.477,.459]],-.028)
  form(root,knit,[[.536,-1.864,.519],[.585,-1.769,.557],[.552,-1.583,.537],[.534,-1.475,.518],[.48,-1.468,.48]],-.026)
  const cord=finish('#302e29',.94)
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
    const crease=.057*sin(a*8+2*v)*sin(a)*Math.max(0,1-v*1.5)
      +.041*Math.exp(-((a-1.01)**2)*11)*sin(42*v+6*a+s)*Math.max(0,1-v)
      +.019*Math.sin(24*a-4*v+s)*Math.exp(-((v-.44)**2)*37)*sin(a)
    return [s*(r.x+offset+crease)*sin(a),
      r.y-.17*(1-u)**7*open,(r.z+offset+crease)*cos(a)-.055]
  }
  // Double-woven racing stripes inset along the raglan seams.
  const trim=finish('#243f91',.82)
  for(const side of [-1,1]) for(const [u,w] of [[.317,.021],[.348,.006]]){
    part(root,surface(3,26,(i,j)=>panel(side,u+w*i,.03+.565*j,.009),false,side<0),trim)
  }
  const lengths=cloth.getLengths(200)
  for(const s of [-1,1]){
    for(const collar of [false,true]){
      const piece=part(root,surface(56,collar?14:32,(u,v)=>{
        const t=collar?.625+.375*v:.625*v
        const j=Math.min(199,Math.floor(t*200))
        const along=T.MathUtils.lerp(lengths[j],lengths[j+1],t*200-j)
        const seam=.31*Math.exp(-Math.abs(t-.625)*77)+.22*Math.exp(-u*150)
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
  const u=.172, v=.478
  const point=(du:number,dv:number)=>new T.Vector3(...panel(1,u+du,v+dv))
  const right=point(.001,0).sub(point(-.001,0))
  const up=point(0,.001).sub(point(0,-.001))
  const normal=right.cross(up).normalize()
  const patch=monogram(root,.389)
  patch.name='EmbroideredGP'
  patch.position.copy(point(0,0)).addScaledVector(normal,.037)
  patch.lookAt(patch.position.clone().add(normal))
  patch.rotateZ(-.095)
  return patch
}

// Only bake opaque, fixed siblings with identical material and shadow flags.
// Preserve separate pivots, numbered morph targets, patches and instance batches.
function batchStatic(parent:T.Group) {
  const batches=new Map<string,T.Mesh[]>()
  for(const child of parent.children) {
    if(!(child instanceof T.Mesh) || child instanceof T.InstancedMesh ||
      Array.isArray(child.material) || child.name || child.morphTargetInfluences || child.material.transparent ||
      child.material.vertexColors || child.material.isShaderMaterial) continue
    const key=[child.material.uuid,child.castShadow,child.receiveShadow].join('/')
    const group=batches.get(key)??[]
    group.push(child)
    batches.set(key,group)
  }
  for(const batch of batches.values()) {
    if(batch.length<2) continue
    const first=batch[0]
    if(Array.isArray(first.material)) continue
    const geometry=mergeGeometries(batch.map(mesh=>{
      mesh.updateMatrix()
      return mesh.geometry.applyMatrix4(mesh.matrix)
    }))
    const merged=part(parent,geometry,first.material)
    merged.castShadow=first.castShadow
    merged.receiveShadow=first.receiveShadow
    for(const child of batch) {
      parent.remove(child)
      child.geometry.dispose()
    }
  }
}

// Yields between the heavy parts so a caller can let clicks and scrolling through.
function* stages() {
  const root=new T.Group(), head = new T.Group()
  head.name='Portrait'
  const pivot=new T.Group(), coat=new T.Group()
  pivot.position.y=-.75
  head.position.y=.75
  pivot.add(head)
  root.add(pivot,coat)
  const silver=finish('#b9afa0',.27,.34)
  const {eyes,expression}=face(head)
  yield
  const wind=hair(head)
  yield
  const frames=new T.Group()
  head.add(frames)
  glasses(frames,silver)
  const patch=jacket(coat)
  yield
  batchStatic(frames)
  batchStatic(coat)
  batchStatic(head)
  yield
  const signal=threadTrace(root,head,patch)
  const contact=contactRig(root,pivot)
  return {scene:root,contact,animate:performanceRig(pivot,coat,eyes,frames,wind,signal,expression)}
}

export function sculpt() {
  const work=stages()
  for(;;) {
    const step=work.next()
    if(step.done) return step.value
  }
}

/** The same character, built without holding the page for its whole duration. */
export async function sculptInStages() {
  const work=stages()
  for(;;) {
    const step=work.next()
    if(step.done) return step.value
    await new Promise<void>(done=>setTimeout(done))
  }
}
