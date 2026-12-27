import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {part,oval,line,finish} from '../scene/sculpt'
import type {V3} from '../data/focusPoints'
import type {StageProps} from './Studio'
import {site} from './routes'

export function box(parent:T.Object3D,mat:T.Material,p:V3,size:V3,r=0){
 return part(parent,r?new RoundedBoxGeometry(...size,2,r):new T.BoxGeometry(...size),mat,p)
}
function group(parent:T.Object3D,...at:V3){
 const o=new T.Group()
 o.position.set(...at)
 parent.add(o)
 return o
}
function disc(parent:T.Object3D,mat:T.Material,p:V3,r:number,h:number,b=r){
 return part(parent,new T.CylinderGeometry(r,b,h,48),mat,p)
}
function grain(){
 const c=document.createElement('canvas')
 c.width=1024;c.height=512
 const g=c.getContext('2d')!
 g.fillStyle='#ce8d59';g.fillRect(0,0,1024,512)
 for(let i=0;i<750;i++){
   g.strokeStyle=i%3?'#65280918':'#ffe5a322'
   g.lineWidth=i%8*.42
   g.beginPath()
   for(let x=0;x<=1024;x+=8)g.lineTo(x,i*.7+3*Math.sin(x*.013+i*.033)+1.8*Math.cos(i*4+x*.022))
   g.stroke()
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return new T.MeshStandardMaterial({map,roughness:.57})
}
// Bake fixed props into one draw per finish. Animated parts stay separate.
function batch(root:T.Group){
 const groups=new Map<T.Material,T.Mesh[]>()
 root.updateMatrixWorld()
 root.traverse(m=>{
  if(!(m instanceof T.Mesh)||m.material.transparent)return
  if(!groups.has(m.material))groups.set(m.material,[])
  groups.get(m.material)!.push(m)
 })
 groups.forEach((items,material)=>{
  if(items.length<2)return
  const pieces=items.map(m=>{
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   g.clearGroups()
   return g.applyMatrix4(m.matrixWorld)
  })
  part(root,mergeGeometries(pieces),material)
  pieces.forEach(g=>g.dispose())
  items.forEach(m=>{m.removeFromParent();m.geometry.dispose()})
 })
}
export function build(place:StageProps['place']){
 const root=new T.Group(), fixed=group(root,0,0,0)
 const reading=place==='library', cafe=place==='cafe', work=place==='work'
 const backdrop=finish(reading?'#b49878':cafe?'#254b43':work?'#263967':'#874333',.94)
 // Painted plaster uses a subtle physical bump texture rather than flat color.
 const plaster=document.createElement('canvas')
 plaster.width=plaster.height=256
 const ctx=plaster.getContext('2d')!
 const pixels=ctx.createImageData(256,256)
 let seed=41
 for(let i=0;i<pixels.data.length;i+=4){
  seed=(seed*16807)%2147483647
  const tone=115+Math.floor(seed%32)
  pixels.data.set([tone,tone,tone,255],i)
 }
 ctx.putImageData(pixels,0,0)
 const bump=new T.CanvasTexture(plaster)
 bump.wrapS=bump.wrapT=T.RepeatWrapping
 bump.repeat.set(18,9)
 backdrop.bumpMap=bump
 backdrop.bumpScale=.026
 const ink=finish('#192927'),wood=grain(),oak=finish('#723d29'),butter=finish('#ffbd32')
 const cream=finish('#ffefd0'),red=finish('#ed4728'),blue=finish('#223c96')
 const brass=finish('#dda157',.29,.48),glow=new T.MeshBasicMaterial({color:'#fff4cc'})
 const cloth=finish(reading?'#427d78':cafe?'#9d4628':'#28253b',.92)
 box(fixed,backdrop,[0,0,-5],[45,22,.25])
 box(fixed,cloth,[0,-2.78,-1.42],[5.4,4,1.25],.55)
 for(const x of [-2.32,2.32])box(fixed,cloth,[x,-3.9,-.05],[1,1.4,3.3],.38)
 if(cafe||reading){
  const side=cafe?1:-1
  const w=group(fixed,side*7,0,-4.6)
  box(w,glow,[0,1,0],[6,8,.25])
  for(let i=-3;i<=3;i+=1.5)box(w,oak,[i,1,.17],[.108,8.1,.2])
  for(const y of [-3,1,3])box(w,oak,[0,y,.17],[6,.12,.2])
  box(w,wood,[0,-3,.25],[6.3,.18,.6])
  // Rubber plant, lit from the window
  const pot=group(fixed,side*3.83,-3.55,-2.8)
  disc(pot,oak,[0,-.08,0],.78,.18)
  disc(pot,oak,[0,-2.1,0],.32,4)
  disc(pot,red,[0,.5,0],.69,1,.53)
  const greens=['#304832','#699146','#17514a'].map(c=>finish(c))
  for(let i=0;i<12;i++){
   const s=i%2?-1:1,y=1.4+i*.28,x=s*(.65+.51*Math.cos(i*.54))
   line(pot,greens[0],[[0,.9,0],[x*.25,y*.81,0],[x,y,.18]],.035)
   oval(pot,greens[i%3],[x,y,.18],[.64,.22,.26]).rotation.z=s*(.27+i*.055)
  }
  const lamp=group(fixed,side*2.73,reading?1.33:1.72,-1.97)
  if(reading)disc(lamp,brass,[0,-2.7,0],.049,5.4)
  else disc(lamp,ink,[0,3,0],.025,6)
  disc(lamp,brass,[0,.36,0],.16,.32)
  disc(lamp,reading?red:butter,[0,0,0],.31,.55,.81)
  disc(lamp,glow,[0,-.28,0],.8,.026)
  oval(lamp,glow,[0,-.27,0],[.17,.16,.17])
  const light=new T.PointLight('#ffb555',5,6)
  light.position.copy(lamp.position);light.position.y-=.48;root.add(light)
 }
 function framedPhoto(id:string,x:number,y:number,width:number,height:number){
  const picture=group(fixed,x,y,-4.65)
  box(picture,oak,[0,0,0],[width+.32,height+.32,.16],.024)
  box(picture,cream,[0,0,.10],[width+.17,height+.17,.07])
  const map=new T.TextureLoader().load(site('personal/'+id+'-thumb.webp'))
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const photo=new T.MeshBasicMaterial({map,color:'#f0e8d9',toneMapped:false})
  part(picture,new T.PlaneGeometry(width,height),photo,[0,0,.15])
 }
 if(reading){
  framedPhoto('13',-3.7,2.02,1.8,1.35)
  const colors=[blue,red,oak,cream,ink,butter,cloth]
  for(let row=0;row<4;row++){
   const y=-3.9+row*2.1
   box(fixed,oak,[4,y,-4],[10,.16,1.64])
   for(let i=0;i<25;i++){
    const h=1.15+.67*Math.abs(Math.sin(i*4.2+row*1.7)),x=i*.38-.75
    if(row===2&&x>1)continue
    box(fixed,colors[(i*5+row*3)%7],[x,y+h/2+.08,-3.99],[.35,h,1.18])
    box(fixed,brass,[x,y+h-.18,-3.39],[.32,.036,.02])
   }
  }
  box(fixed,oak,[4.4,0,-4],[.16,12,1.7])
  for(const x of [-2.32,2.32])disc(fixed,oak,[x,-5.6,-.11],.26,2.4)
  box(fixed,cloth,[0,-4.7,-.43],[4.56,.69,2.5],.33)
  disc(fixed,oak,[-2.65,-5,1.84],.24,3.8)
  disc(fixed,wood,[-2.65,-3.1,1.84],1.33,.18)
 }else{
  if(cafe)framedPhoto('06',-4.63,.67,2.55,3.4)
  else if(work)framedPhoto('01',-3.96,.67,3.15,2.33)
  else framedPhoto('12',-3.96,.67,3.15,2.36)
  for(let i=0;i<40;i++)box(fixed,work?blue:oak,[-14+i*.71,-3.6,-4.71],[.64,4,.25])
  box(fixed,oak,[0,-1.56,-4.6],[34,.14,.49])
  box(fixed,work?ink:wood,[0,-3.22,4],[19,.32,5.7],.1)
 }
 const shadow=new T.MeshBasicMaterial({color:'#3f160b',transparent:true,opacity:.22,depthWrite:false})
 function notebook(x:number,z:number){
  const n=group(fixed,x,reading?-3:-3.05,z)
  n.rotation.y=.32
  oval(n,shadow,[0,0,0],[1.35,.012,.88])
  box(n,blue,[0,.09,0],[2.12,.17,1.39],.045)
  box(n,cream,[0,.09,.035],[2.07,.085,1.36])
  box(n,red,[-.72,.19,0],[.077,.017,1.39])
  const pencil=group(n,.2,.24,0)
  pencil.rotation.z=Math.PI/2;pencil.rotation.x=-.43
  disc(pencil,butter,[0,0,0],.045,1.55)
  disc(pencil,cream,[0,.85,0],0,.15,.045)
  disc(pencil,red,[0,-.84,0],.045,.13)
 }
 if(cafe||reading)notebook(reading?-2.65:-.87,reading?1.76:2.16)
 const grip=group(root,0,0,0), sleeve=group(root,0,0,0)
 const wrist=new T.Vector3(),elbow=new T.Vector3(2.12,-2.72,1.69),up=new T.Vector3(0,1,0)
 const mugShadow=group(root,1.19,-3.052,2.19)
 function cup(parent:T.Group,mat:T.Material,s:number){
  disc(parent,mat,[0,0,0],.45,.79,.343)
  disc(parent,cream,[0,.397,0],.449,.018)
  disc(parent,oak,[0,.408,0],.393,.015)
  part(parent,new T.TorusGeometry(.228,.066,10,28),mat,[s*.46,.015,0])
  part(parent,new T.TorusGeometry(.278,.012,7,36),cream,[0,.42,0]).rotation.x=Math.PI/2
 }
 if(cafe){
  const guest=group(fixed,-1.53,-2.636,3.91)
  cup(guest,cream,-1)
  oval(guest,shadow,[0,-.416,0],[.72,.009,.58])
  oval(mugShadow,shadow,[0,0,0],[.67,.009,.54])
  cup(grip,blue,1)
  const skin=finish('#bc7148'),coat=finish('#ffce48',.93)
  oval(grip,skin,[.69,-.038,.09],[.216,.302,.24])
  for(let i=0;i<4;i++){
   const y=.151-i*.122
   line(grip,skin,[[.71,y,.20],[.58,y,.252],[.463,y,.18],[.443,y,-.022]],.07)
   oval(grip,skin,[.45,y,-.022],[.066,.068,.064])
  }
  line(grip,skin,[[.75,.055,.03],[.6,.24,-.105],[.451,.247,-.139]],.098,.17)
  line(fixed,coat,[[1.14,-2.61,-.04],[1.83,-2.644,.68],elbow.toArray()],.405)
  oval(fixed,coat,elbow.toArray(),[.41,.4,.41])
  disc(sleeve,coat,[0,0,0],.281,1,.396)
  disc(sleeve,ink,[0,.446,0],.27,.11,.293)
 }
 const leaf=group(root,0,-2.71,1.6)
 if(reading){
  const stand=group(fixed,0,-2.71,1.6)
  stand.rotation.x=leaf.rotation.x=.54
  for(const s of [-1,1]){
   const half=group(stand,0,0,0)
   half.rotation.z=s*.19
   box(half,blue,[s*.75,-.17,0],[1.51,.13,1.88],.035)
   box(half,cream,[s*.737,-.046,0],[1.45,.19,1.77],.04)
  }
  for(const k of [-1,1]){
   const page=group(stand,0,0,0)
   page.rotation.z=k*.19
   for(let i=0;i<11;i++)box(page,oak,[k*.74,.059,(i-5)*.132],[i%5===0?.65:1.07,.009,.012])
  }
  box(leaf,cream,[.73,.07,0],[1.45,.012,1.75])
  for(let i=0;i<10;i++)box(leaf,oak,[.73,.079,(i-5)*.132],[i%4===0?.67:1.04,.006,.012])
  box(fixed,oak,[0,-3.84,1.54],[.27,1.9,.32])
  box(fixed,oak,[0,-3.12,1.54],[2.72,.26,1.55]).rotation.x=.54
 }
 if(work){
  const lid=group(fixed,0,-2.53,2.5)
  lid.rotation.x=-.24
  box(lid,finish('#435069',.35,.24),[0,0,0],[3.4,1.92,.103],.05)
  box(fixed,ink,[0,-3,1.64],[3.46,.1,1.54],.04)
  for(const x of [-1,1])for(const y of [-1,1])box(lid,cream,[x*.235,.15+y*.096,.061],[.242,.052,.012]).rotation.z=-x*y*.86
  box(lid,butter,[0,.15,.061],[.064,.56,.015]).rotation.z=-.33
 }else if(!reading&&!cafe){
  for(let i=0;i<3;i++){
   const stack=group(fixed,0,-3+i*.052,2.61)
   stack.rotation.y=[.12,-.11,.28][i]
   box(stack,[cream,red,blue][i],[0,0,0],[2.7,.049,1.9],.018)
   box(stack,butter,[-.64,.031,.24],[.91,.01,.65])
  }
 }
 batch(fixed)
 function animate(sip:number,turn:number){
  if(cafe){
   grip.position.set(1.19-1.04*sip,-2.65+1.76*sip,2.19-.39*sip+.25*Math.sin(sip*Math.PI))
   grip.rotation.x=-.49*sip**4
   wrist.set(.795,-.13,.1).applyQuaternion(grip.quaternion).add(grip.position)
   sleeve.position.lerpVectors(elbow,wrist,.5)
   sleeve.scale.y=wrist.distanceTo(elbow)
   sleeve.quaternion.setFromUnitVectors(up,wrist.sub(elbow).normalize())
   mugShadow.scale.setScalar(1-.92*sip)
  }
  if(reading)leaf.rotation.z=.19+turn*(Math.PI-.38)
 }
 return {root,animate}
}
