import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { finish, line, oval, part, surface } from './sculpt'
import { monogram } from './embroidery'
import type { V3 } from '../data/focusPoints'

const {sin,cos,PI}=Math
const {lerp,smoothstep,clamp}=T.MathUtils

// The rear faces local +Z. All grip geometry is authored against the
// physical edge of the case so it stays in contact through the wrist turn.
function phone(parent:T.Bone) {
  const metal=finish('#94a3a6',.48,.45)
  const enamel=finish('#a95f4d',.78,.04)
  const glass=finish('#172832',.31,.27)
  const silver=finish('#c9ceca',.45,.26)
  const lens=finish('#263b49',.23,.21)
  silver.emissive.set('#394744')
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
    oval(parent,silver,[-.215,y+.035,.128],[.013,.009,.005])
  }
  oval(parent,silver,[.025,.517,.058],[.032,.032,.009])
  monogram(parent,.302,false).position.set(.121,.257,.062)
  return (t:number)=>{
    const reflect=T.MathUtils.smoothstep(t,.61,.75)*(1-T.MathUtils.smoothstep(t,.76,.89))
    silver.emissiveIntensity=.15+reflect
  }
}

// Vary the cross section along each digit and round the distal pad.
// Bake skin parts into one indexed surface, leaving the nails separate.
function grip(hand:T.Bone) {
  const skin=finish('#ffffff',.63)
  skin.vertexColors=true
  const nail=finish('#cf8e72',.46)
  const pieces:T.BufferGeometry[]=[]
  const bones:T.Bone[]=[], skinIndex:number[]=[],skinWeight:number[]=[]
  const joint=(name:string,base:T.Bone,p:V3)=>{
    const bone=new T.Bone()
    bone.name=name
    bone.position.set(...p)
    base.add(bone)
    bones.push(bone)
    return bone
  }
  const palm=joint('Palm',hand,[0,0,0])
  const fingers:{base:T.Bone;tip:T.Bone}[]=[]
  const tone=new T.Color('#af6446'), tip=new T.Color('#d58564')
  function loft(path:V3[],widths:number[],depths:number[],finger=false,thumb=false) {
    const boneIndex=bones.length
    if(finger) {
      const base=joint('Knuckle'+fingers.length,palm,path[2])
      const tip=joint('Finger'+fingers.length,base,[path[4][0]-path[2][0],path[4][1]-path[2][1],path[4][2]-path[2][2]])
      fingers.push({base,tip})
    } else if(thumb) joint('Thumb',palm,path[1])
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
      const bend=finger||thumb?T.MathUtils.smoothstep(v*last,.85,2.52):0
      const curl=finger?T.MathUtils.smoothstep(v*last,3.22,4.94):0
      skinIndex.push(0,bend?boneIndex:0,curl?boneIndex+1:0,0)
      skinWeight.push(1-bend,bend-curl,curl,0)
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
      [x-.17,y+lift*.33,.211],[end+.166,y+lift*.73,.176],[end+.059,y+lift,.142],
      [end+.016,y+lift,.118],[end,y+lift,.115]],
      [.1,.99,1.13,1,.96,.85,.59,.045].map(k=>k*size),
      [.12,1.02,1.13,1,.99,.91,.63,.04].map(k=>k*size),true)
    const plate=oval(hand,nail,[end+.055,y+lift,.142+size*.88],[.049,size*.57,.009])
    fingers[i].tip.attach(plate)
    plate.rotation.set(0,-.32,-lift*.62)
  }
  // Opposing thumb runs behind the device and braces the side rail.
  loft([[.192,-.642,.209],[.402,-.521,.152],[.446,-.336,.036],
    [.427,-.155,-.074],[.312,.001,-.131],[.273,.059,-.132]],
    [.106,.118,.095,.08,.071,.006],[.104,.098,.093,.082,.068,.006],false,true)
  const geometry=mergeGeometries(pieces)
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeight,4))
  const mesh=new T.SkinnedMesh(geometry,skin)
  mesh.name='GrippingHand'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  hand.add(mesh)
  hand.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  pieces.forEach(g=>g.dispose())
  const ring=finish('#bdc6c5',.4,.49)
  const band=part(hand,new T.TorusGeometry(.085,.014,7,32),ring,[-.037,-.364,.2])
  fingers[2].base.attach(band)
  band.rotation.set(0,1.2,-.19)
  const thumb=bones[bones.length-1]
  return (time:number)=>{
    fingers.forEach(({base,tip},i)=>{
      const lead=[.271,.286,.303,.321][i]
      const open=1-smoothstep(time,lead,lead+.061)
      const pressure=smoothstep(time,.386,.457)*(1-smoothstep(time,.48,.62))
      const rest=smoothstep(time,.71,.749)*(1-smoothstep(time,.759,.8))
      base.rotation.y=open*(.54-i*.048)
      base.rotation.z=(i-1.5)*open*.092
      tip.rotation.y=.32*open-.022*pressure-.011*rest
      tip.rotation.z=.064*open*(i-1)
    })
    thumb.rotation.y=-.51*(1-smoothstep(time,.256,.36))
    thumb.rotation.x=.16*(1-smoothstep(time,.276,.391))
  }
}

// Axial meshes point down local Y. The sleeve is knit at the cuff and
// flares over the forearm. Soft folds taper out towards the elbow.
function sleeve(bone:T.Bone,upper:boolean) {
  const wool=finish('#e3ae34',.9)
  const seam=finish('#8c7433',.77)
  const profile=(v:number)=>upper?.37+.065*sin(PI*v)-.045*v:
    .205+.136*v+.048*sin(v*PI)+.024*sin(46*v)*Math.exp(-5*v)
  const panel=(u:number,v:number,offset=0):V3=>{
    const a=2*PI*u
    const r=profile(v)+offset+.011*sin(6*a+v*4)
    return [r*sin(a),-v,r*cos(a)]
  }
  part(bone,surface(36,36,(u,v)=>panel(u,upper?v:.066+v*.934),true,true),wool)
  if(upper){
    // Round the sleeve head into the jacket instead of exposing the tube.
    oval(bone,wool,[0,.006,0],[.371,.149,.371])
    return
  }
  const knit=finish('#35322c',.87)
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
  const device=new T.Bone()
  device.name='CallDevice'
  // The clip drives the grasp transform. Switch the case between matching
  // local frames only during the dwell, when device and palm coincide.
  rig.add(arm,forearm,hand,device)
  root.add(rig)
  const caseGroup=new T.Bone()
  device.add(caseGroup)
  const pulse=phone(caseGroup)
  const close=grip(hand)
  // A weighted desk stand supports the phone before the hand arrives.
  const stand=new T.Group()
  stand.name='DeskStand'
  stand.position.set(.49,-2.054,1.61)
  stand.rotation.y=.22
  rig.add(stand)
  const rubber=finish('#383835',.88)
  part(stand,new RoundedBoxGeometry(.978,.153,.64,3,.058),rubber,[0,-.774,-.053])
  part(stand,new RoundedBoxGeometry(.37,1.6,.09,3,.037),rubber,[0,-1.39,-.189])
  part(stand,new RoundedBoxGeometry(.69,.12,.052,3,.025),rubber,[0,-.655,.242]).rotation.x=-.29
  const reach=new T.Vector3()
  const screen=new T.Vector3()
  const dock=new T.Group()
  dock.position.copy(stand.position)
  dock.rotation.set(-17*PI/180,12.6*PI/180,0,'YXZ')
  rig.add(dock)
  const owner=(t:number,reverse:boolean)=>{
    if(t>=.73)return 'AtEar'
    if(t>.394)return reverse?'Returning':'Lifted'
    if(t>=.384)return 'Grasped'
    if(t>.15)return reverse?'Released':'Approaching'
    return 'OnStand'
  }
  sleeve(arm,true)
  sleeve(forearm,false)
  const joint=oval(rig,finish('#e3ae34',.8),[0,0,0],[.355,.356,.351])
  const down=new T.Vector3(0,-1,0), axis=new T.Vector3(), pole=new T.Vector3()
  const wrist=new T.Vector3(), elbow=new T.Vector3(), shoulder=new T.Vector3(1.52,-2.56,.12)
  const aim=(bone:T.Bone,from:T.Vector3)=>{
    bone.position.copy(from)
    axis.subVectors(elbow,from)
    bone.scale.y=axis.length()
    bone.quaternion.setFromUnitVectors(down,axis.normalize())
  }
  function update(visible:boolean,t:number){
    rig.visible=visible
    if(!visible) return
    pulse(t)
    const pick=smoothstep(t,.176,.345)
    const lift=smoothstep(t,.388,.68)
    const buzz=sin(t*397)*smoothstep(t,0,.014)*(1-smoothstep(t,.083,.125))
    // Mixer caches unchanged tracks on the stand. Write vibration to
    // the case group, never accumulate an offset on the animated bone.
    caseGroup.position.x=.019*buzz
    caseGroup.rotation.z=.023*buzz
    close(t)
    const arc=Math.sin(PI*pick)
    reach.set(.987*(1-pick)+.11*arc,-.68*(1-pick)+.056*arc,.213*arc)
    hand.position.copy(reach.applyQuaternion(device.quaternion)).add(device.position)
    hand.quaternion.copy(device.quaternion)
    hand.rotateZ(.29*(1-pick)+.097*arc)
    hand.rotateX(-.145*arc)
    const parent=t>=.384?hand:dock
    if(caseGroup.parent!==parent) parent.add(caseGroup)
    caseGroup.localToWorld(screen.set(0,.185,-.056))
    const lead=smoothstep(t,.148,.288)
    const raise=.079*lead+.12*lift-.044*smoothstep(t,.675,.768)
    shoulder.set(1.478-.138*lead,-2.56+raise,.12+.227*lead-.13*lift)
    wrist.set(.201,-.89,.219).applyQuaternion(hand.quaternion).add(hand.position)
    // Two-bone solve, with an outward pole to keep the elbow clear of the
    // torso. Keep the wrist fixed in the handset's coordinate system.
    axis.subVectors(wrist,shoulder)
    const upper=1.79, lower=2.11
    const d=clamp(axis.length(),lower-upper+.001,upper+lower-.001)
    axis.normalize()
    pole.set(.82+.14*lift+.08*arc,-1,.44+.087*lead)
    pole.addScaledVector(axis,-axis.dot(pole))
    if(pole.lengthSq()<.001) pole.set(-axis.y,axis.x,0)
    pole.normalize()
    // Keep the grip fixed. Absorb unreachable distance at the shoulder.
    shoulder.copy(wrist).addScaledVector(axis,-d)
    const along=(upper*upper-lower*lower+d*d)/(2*d)
    elbow.copy(shoulder).addScaledVector(axis,along)
      .addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)))
    joint.position.copy(elbow)
    aim(arm,shoulder)
    aim(forearm,wrist)
  }
  return {update,screen,owner}
}
