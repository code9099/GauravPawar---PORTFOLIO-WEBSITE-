import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { finish, line, oval, part, surface } from './sculpt'
import type { V3 } from '../data/focusPoints'

const {sin,cos,PI}=Math
const {lerp}=T.MathUtils

// The rear faces local +Z. All grip geometry is authored against the
// physical edge of the case so it stays in contact through the wrist turn.
function phone(parent:T.Bone) {
  const metal=finish('#ad8065',.27,.55)
  const enamel=finish('#282744',.3,.29)
  const glass=finish('#100f21',.14,.34)
  const gold=finish('#ffd79c',.28,.38)
  const lens=finish('#1c2340',.12,.3)
  gold.emissive.set('#965322')
  const block=(m:T.Material,size:V3,radius:number,at:V3)=>
    part(parent,new RoundedBoxGeometry(...size,3,radius),m,at)
  block(metal,[.704,1.426,.099],.048,[0,0,0])
  block(glass,[.694,1.409,.03],.015,[0,0,-.04])
  const back=block(enamel,[.685,1.406,.046],.022,[0,0,.035])
  const colors=[]
  const position=back.geometry.attributes.position
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i)
    const sheen=.44+.38*(y+.7)+.45*Math.exp(-((x+.23*y+.08)**2)*56)
    colors.push(sheen,sheen,sheen*1.15)
  }
  back.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  enamel.vertexColors=true
  block(metal,[.021,.158,.044],.01,[.351,.155,0])
  block(glass,[.246,.48,.054],.027,[-.187,.427,.072])
  for(const y of [.322,.537]) {
    part(parent,new T.TorusGeometry(.088,.011,7,36),metal,[-.187,y,.105])
    oval(parent,glass,[-.187,y,.101],[.085,.085,.024])
    oval(parent,lens,[-.187,y,.12],[.051,.051,.01])
    oval(parent,gold,[-.215,y+.035,.128],[.013,.009,.005])
  }
  oval(parent,gold,[.025,.517,.058],[.032,.032,.009])
  // An enamel version of the lapel insignia above the fingers.
  const star=new T.Shape()
  star.moveTo(0,.084)
  for(let i=0;i<4;i++) {
    const a=PI*.5*i
    star.quadraticCurveTo(.012*(cos(a)+sin(a)),.012*(cos(a)-sin(a)),.084*cos(a),-.084*sin(a))
  }
  part(parent,new T.ShapeGeometry(star),gold,[.122,.243,.061])
  const glow=new T.MeshBasicMaterial({color:'#ffdaa1',transparent:true,opacity:0,depthWrite:false})
  for(let i=0;i<2;i++) {
    const arc=part(parent,new T.TorusGeometry(.118+i*.046,.005,5,22,1.5),glow,[.122,.243,.063])
    arc.rotation.z=.03
    arc.castShadow=false
  }
  return (t:number)=>{
    const pulse=T.MathUtils.smoothstep(t,.64,.79)*(1-T.MathUtils.smoothstep(t,.81,.98))
    glow.opacity=pulse
    gold.emissiveIntensity=1+2*pulse
  }
}

// Vary the cross section along each digit and round the distal pad.
// Bake skin parts into one indexed surface, leaving the nails separate.
function grip(hand:T.Bone) {
  const skin=finish('#ffffff',.63)
  skin.vertexColors=true
  const nail=finish('#eda989',.46)
  const pieces:T.BufferGeometry[]=[]
  const tone=new T.Color('#af6446'), tip=new T.Color('#d58564')
  function loft(path:V3[],widths:number[],depths:number[],finger=false) {
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const last=path.length-1
    const center=new T.Vector3(),tangent=new T.Vector3(),across=new T.Vector3(),normal=new T.Vector3()
    const p=new T.Vector3(), front=new T.Vector3(0,0,1)
    const mesh=surface(16,last*4,(u,v)=>{
      if(!u) {
        curve.getPoint(v,center)
        curve.getTangent(v,tangent)
        across.crossVectors(tangent,front).normalize()
        normal.crossVectors(across,tangent).normalize()
      }
      const a=2*PI*u, i=Math.min(last-1,Math.floor(last*v)),f=last*v-i
      const sample=(r:number[])=>lerp(r[i],r[i+1],f)
      p.copy(center).addScaledVector(across,sample(widths)*cos(a)).addScaledVector(normal,sample(depths)*sin(a))
      const color=tone.clone().lerp(tip,finger?v*.72:.05)
      color.multiplyScalar(.85+.15*sin(a)+.06*sin(PI*f))
      return [p.x,p.y,p.z,color]
    },true,true)
    pieces.push(mesh)
  }
  loft([[.215,-.996,.219],[.195,-.877,.222],[.196,-.699,.196],[.212,-.518,.187],
    [.238,-.337,.186],[.257,-.212,.173],[.247,-.129,.17]],
    [.12,.165,.18,.199,.18,.121,.007],[.1,.137,.141,.147,.131,.102,.008])
  // The index leads. Each successive knuckle sits lower and farther
  // from the top of the phone. Fingertips cross the back at different angles.
  for(let i=0;i<4;i++) {
    const y=-.096-i*.142
    const end=[-.27,-.324,-.287,-.186][i]
    const lift=[.103,.071,.039,-.006][i]
    const size=[.079,.084,.079,.067][i]
    const x=.251-i*.026
    loft([[x+.042,y-.202,.196],[x+.015,y-.101,.246],[x-.059,y-.009,.243],
      [x-.17,y+lift*.33,.211],[end+.166,y+lift*.73,.166],[end+.059,y+lift,.131],
      [end+.016,y+lift,.118],[end,y+lift,.115]],
      [.1,.99,1.13,1,.96,.85,.59,.045].map(k=>k*size),
      [.12,1.02,1.13,1,.99,.91,.63,.04].map(k=>k*size),true)
    const plate=oval(hand,nail,[end+.055,y+lift,.131+size*.88],[.054,size*.64,.013])
    plate.rotation.set(0,-.32,-lift*.62)
  }
  // Opposing thumb runs behind the device and braces the side rail.
  loft([[.192,-.642,.209],[.352,-.521,.118],[.386,-.336,.036],
    [.369,-.155,-.069],[.312,.001,-.131],[.273,.059,-.132]],
    [.106,.118,.095,.08,.071,.006],[.104,.098,.093,.082,.068,.006])
  part(hand,mergeGeometries(pieces),skin)
  pieces.forEach(g=>g.dispose())
  const ring=finish('#f8c17e',.24,.62)
  const band=part(hand,new T.TorusGeometry(.085,.014,7,32),ring,[-.037,-.364,.2])
  band.rotation.set(0,1.2,-.19)
}

// Axial meshes point down local Y. The sleeve is knit at the cuff and
// flares over the forearm. Soft folds taper out towards the elbow.
function sleeve(bone:T.Bone,upper:boolean) {
  const wool=finish('#292c46',.81)
  const seam=finish('#414360',.77)
  const profile=(v:number)=>upper?.37+.065*sin(PI*v)-.045*v:
    .205+.136*v+.048*sin(v*PI)+.024*sin(46*v)*Math.exp(-5*v)
  const panel=(u:number,v:number,offset=0):V3=>{
    const a=2*PI*u
    const r=profile(v)+offset+.011*sin(6*a+v*4)
    return [r*sin(a),-v,r*cos(a)]
  }
  part(bone,surface(36,36,(u,v)=>panel(u,upper?v:.066+v*.934),true,true),wool)
  if(upper) return
  const knit=finish('#19192b',.87)
  part(bone,surface(108,8,(u,v)=>{
    const a=PI*2*u, r=.215+.009*cos(a*54)+.009*sin(PI*v)
    return [r*sin(a),-.096*v+.035,r*cos(a)]
  },true,true),knit)
  for(const v of [-.035,.062]) {
    line(bone,seam,Array.from({length:36},(_,i)=>[.219*sin(i*PI/18),-v,.219*cos(i*PI/18)] as V3),.008,0,true)
  }
  line(bone,seam,Array.from({length:35},(_,i)=>panel(.075,.064+i*.026,.004)),.008,.35)
}

export function makeHandset(root:T.Group) {
  const rig=new T.Group()
  const hand=new T.Bone(),arm=new T.Bone(),forearm=new T.Bone()
  hand.name='CallGrip'
  arm.name='CallShoulder'
  forearm.name='CallWrist'
  rig.add(arm,forearm,hand)
  root.add(rig)
  const pulse=phone(hand)
  grip(hand)
  sleeve(arm,true)
  sleeve(forearm,false)
  const joint=oval(rig,finish('#292c46',.8),[0,0,0],[.355,.356,.351])
  const down=new T.Vector3(0,-1,0), axis=new T.Vector3(), pole=new T.Vector3()
  const wrist=new T.Vector3(), elbow=new T.Vector3(), shoulder=new T.Vector3(1.52,-2.56,.12)
  const aim=(bone:T.Bone,from:T.Vector3)=>{
    bone.position.copy(from)
    axis.subVectors(elbow,from)
    bone.scale.y=axis.length()
    bone.quaternion.setFromUnitVectors(down,axis.normalize())
  }
  return (visible:boolean,t:number)=>{
    rig.visible=visible
    if(!visible) return
    pulse(t)
    wrist.set(.201,-.89,.219).applyQuaternion(hand.quaternion).add(hand.position)
    // Two-bone solve, with an outward pole to keep the elbow clear of the
    // torso. Keep the wrist fixed in the handset's coordinate system.
    axis.subVectors(wrist,shoulder)
    const d=Math.max(.01,axis.length()), upper=1.79, lower=2.11
    axis.normalize()
    pole.set(.76,-1,.45)
    pole.addScaledVector(axis,-axis.dot(pole)).normalize()
    const along=(upper*upper-lower*lower+d*d)/(2*d)
    elbow.copy(shoulder).addScaledVector(axis,along)
      .addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)))
    joint.position.copy(elbow)
    aim(arm,shoulder)
    aim(forearm,wrist)
  }
}
