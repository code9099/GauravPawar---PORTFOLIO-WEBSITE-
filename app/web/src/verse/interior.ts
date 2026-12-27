import {site} from './routes'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {roam} from './roam'
import {surfaces} from './surfaces'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {quality} from './stream'
import {isStill} from '../store'
import {usePlayer} from '../music/player'
export const V=T.Vector3
export type SetDesign=(kit:ReturnType<typeof interior>)=>{start:T.Vector3;seat:T.Vector3;aim:T.Vector3;light:T.Light;animate:(t:number,active:string,k:number,camera:T.PerspectiveCamera)=>void}
export function interior(){
 const scene=new T.Scene()
 const materials=surfaces(scene)
 scene.background=new T.Color('#221c16')
 const map=(draw:(c:CanvasRenderingContext2D)=>void)=>{
  const el=document.createElement('canvas');el.width=el.height=512
  const ctx=el.getContext('2d')!;ctx.scale(.5,.5);draw(ctx)
  const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 const mat=(color:string,roughness=.68,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const glow=(color:string)=>new T.MeshBasicMaterial({color})
 const {wood,hide,plaster,floor}=materials
 const gold=mat('#c8954c',.26,.64),dark=mat('#211912'),paper=mat('#f4dfb6')
 function put(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,key=''){
  const obj=new T.Mesh(g,m);obj.position.set(x,y,z);obj.name=key;scene.add(obj);return obj
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,key='',r=.005)=>put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,key)
 const cyl=(x:number,y:number,z:number,r:number,h:number,m:T.Material,key='',b=r)=>put(new T.CylinderGeometry(r,b,h,40),m,x,y,z,key)
 const line=(a:number[],b:number[],r:number,m:T.Material,key='')=>{
  const p=new V(...a),q=new V(...b),mid=p.clone().lerp(q,.5)
  const o=cyl(mid.x,mid.y,mid.z,r,p.distanceTo(q),m,key)
  o.quaternion.setFromUnitVectors(new V(0,1,0),q.sub(p).normalize());return o
 }
 const shade=new T.MeshBasicMaterial({map:map(c=>{
  const g=c.createRadialGradient(512,512,10,512,512,510);g.addColorStop(0,'#080301ed');g.addColorStop(1,'#08030100');c.fillStyle=g;c.fillRect(0,0,1024,1024)
 }),transparent:true,depthWrite:false})
 const shadow=(x:number,y:number,z:number,w:number,d:number)=>{put(new T.PlaneGeometry(w,d),shade,x,y+.001,z).rotation.x=-Math.PI/2}
 let drops:T.Texture|undefined
 let outdoors:T.Texture|undefined
 let version=0
 function windowPane(day:boolean){
  // Match the four UV islands exported by ROOM_REVIEW/PHASE_4/bake.py.
  const bounce=new T.TextureLoader().load(site('interiors/'+(day?'library':'cafe')+'-bounce.png'),()=>version++)
  bounce.colorSpace=T.SRGBColorSpace
  bounce.channel=1
  for(const mesh of scene.children){
   if(!(mesh instanceof T.Mesh))continue
   const {x,z}=mesh.position
   const island=mesh.material===floor?0:mesh.material!==plaster?-1:x===-4?1:x===4?2:z===4.5?3:-1
   if(island<0)continue
   const uv=mesh.geometry.attributes.uv.clone()
   for(let i=0;i<uv.count;i++)uv.setXY(i,.01+(island%2)*.5+.48*uv.getX(i),.01+Math.floor(island/2)*.5+.48*uv.getY(i))
   mesh.geometry.setAttribute('uv1',uv)
   mesh.material=mesh.material.clone()
   mesh.material.lightMap=bounce
   mesh.material.lightMapIntensity=day?3.4:4
   if(day&&island)mesh.material.color.set('#96917a')
  }
  // Window reveals, brass catches and a rail outside the glazing.
  for(const x of [-2.9,-1.1,.1]){
   box(x,1.85,-2.825,.018,2.96,.036,wood)
   box(x,1.32,-2.795,.034,.13,.022,gold)
   line([x,1.31,-2.77],[x+.09,1.31,-2.77],.009,gold)
  }
  for(const y of [.72,1.04])line([-3.5,y,-3.78],[.8,y,-3.78],.025,dark)
  for(let i=0;i<20;i++)line([-3.48+i*.22,.18,-3.78],[-3.48+i*.22,1.05,-3.78],.011,dark)
  for(const x of [-3.81,3.81]){
   if(day&&x>0)continue
   box(x,2.04,.5,.14,.34,.085,gold)
   cyl(x*.96,2.12,.5,.092,.29,glow('#ffe3b4'))
   for(const y of [1.967,2.27])cyl(x*.96,y,.5,.098,.027,gold)
   line([x,2,.5],[x*.96,2,.5],.018,gold)
  }
  const outside=(day?'garden':'street')+(innerWidth<850?'-mobile':'')
  outdoors=new T.TextureLoader().load(site('interiors/'+outside+'.jpg'),()=>version++)
  outdoors.colorSpace=T.SRGBColorSpace
  const view=put(new T.SphereGeometry(18,64,40),new T.MeshBasicMaterial({
   side:T.BackSide,map:outdoors,color:day?0xfff9ee:0x97bdf0,toneMapped:false
  }),-1.4,1.55,-2.94)
  view.rotation.y=day?3.91:1.6
  view.scale.x=-1
  const glass=new T.MeshStandardMaterial({color:0x52657b,metalness:.45,roughness:.15,opacity:day?.085:.18,transparent:true,depthWrite:false})
  put(new T.PlaneGeometry(3,2.9),glass,-1.4,1.85,-2.95,'Window')
  if(!day){
   for(const moving of [false,true]){
    const tex=map(c=>{
     for(let i=0;i<(moving?95:3200);i++){
      const x=Math.random()*1024,y=Math.random()*1024,r=.5+Math.random()*1.9
      c.fillStyle='#10182082';c.beginPath();c.ellipse(x,y,r,r*1.6,0,0,7);c.fill()
      c.fillStyle='#d2e6ff7a';c.fillRect(x-r*.6,y+r*.45,r,moving?30*Math.random():r*.6)
     }
    })
    if(moving){drops=tex;tex.wrapT=T.RepeatWrapping}
    put(new T.PlaneGeometry(3,2.9),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),-1.4,1.85,moving?-2.93:-2.94,'Window')
   }
  }
  for(let i=0;i<=5;i++)box(-2.9+i*.6,1.85,-2.89,.047,3,.1,dark)
  for(const y of [.4,1.2,2.65,3.3])box(-1.4,y,-2.88,3,.055,.13,dark)
  box(-1.4,.4,-2.83,3.2,.09,.34,wood)
  const sun=new T.DirectionalLight(day?0xffefca:0xb6dfff,day?.83:.31)
  sun.position.set(-4,3,-5);scene.add(sun,new T.HemisphereLight(0xffe5cd,0x513021,day?.92:.61))
 }
 box(-3.45,1.75,-3.05,1.1,3.5,.1,plaster)
 box(2.05,1.75,-3.05,3.9,3.5,.1,plaster)
 box(-1.4,.2,-3.05,3,.4,.1,plaster)
 box(-1.4,3.4,-3.05,3,.2,.1,plaster)
 for(const x of [-2.94,.14]){
  box(x,1.87,-2.91,.11,3.11,.25,wood)
  box(x,1.87,-2.77,.135,3.15,.04,dark)
 }
 for(const y of [.27,1.22,2.16])cyl(-.66,y,4.228,.019,.14,gold)
 box(.52,1.08,4.185,.115,.29,.03,gold)
 line([.48,1.1,4.11],[.295,1.1,4.11],.023,gold)
 box(1.04,1.3,4.38,.14,.18,.04,paper)
 box(1.04,1.3,4.353,.057,.097,.023,dark)
 box(0,1.75,4.5,8,3.5,.1,plaster)
 put(new T.PlaneGeometry(8,7.5),floor,0,.025,.75).rotation.x=-Math.PI/2
 for(const x of [-4,4]){
  box(x,1.75,.75,.1,3.5,7.5,plaster)
  for(const y of [.1,.98,3.34])box(x*.98,y,.75,.12,.11,7.5,wood)
  for(let j=0;j<10;j++)box(x*.98,.53,-2.87+j*.79,.075,.87,.056,wood)
  shadow(x*.7,.026,2.65,1.95,1.84)
 }
 for(const y of [.1,.98,3.34])box(0,y,4.39,8,.12,.12,wood)
 for(let i=-5;i<=5;i++)box(i*.77,.53,4.38,.056,.87,.075,wood)
 for(let j=-2;j<5;j++)box(0,3.42,j,8,.18,.14,wood)
 box(0,1.2,4.33,1.35,2.4,.14,wood)
 for(const y of [.65,1.78])box(0,y,4.24,1.08,.97,.062,dark)
 cyl(.49,1.08,4.16,.048,.095,gold)
 for(const x of [-2.78,2.78]){
  box(x,1.95,4.36,1.16,1.53,.08,wood)
  box(x,1.95,4.305,1.065,1.435,.035,paper)
  box(x,1.95,4.277,.93,1.3,.03,plaster)
  for(let j=0;j<9;j++)put(new T.TorusGeometry(.13+j*.035,.003,6,64),gold,x,1.9+j*.015,4.25)
  const sconce=new T.PointLight(0xffcd8c,1.7,3)
  sconce.position.set(x,2.55,3.89);scene.add(sconce)
  box(x,2.8,4.08,.67,.046,.12,gold)
  line([x,2.8,4.1],[x,2.8,4.42],.012,gold)
 }
 const back=new T.PointLight(0xffd19b,5,5)
 back.position.set(0,2.48,3.27);scene.add(back)
 cyl(0,2.77,3.27,.14,.32,glow('#ffe4b0'))
 cyl(0,3.16,3.27,.015,.49,gold)
 box(0,3.55,0,8,.1,9,mat('#b9a88a'))
 for(const x of [-.704,.704])box(x,1.23,4.21,.077,2.46,.1,wood)
 box(0,2.447,4.21,1.49,.084,.1,wood)
 for(const x of [-3.87,3.87]){
  for(const y of [.18,1.052,3.24])box(x,y,.75,.045,.023,7.5,gold)
  for(let j=0;j<10;j++)box(x*.999,.565,-2.48+j*.79,.045,.728,.71,wood)
 }
 for(const x of [-2.78,2.78])shadow(x,.026,2.67,1.46,1.34)
 return {get version(){return version},rain(t:number){if(drops)drops.offset.y=t*.066},scene,materials,hide,map,mat,glow,wood,gold,dark,paper,put,box,cyl,line,shadow,windowPane}
}

export function mount(canvas:HTMLCanvasElement,design:SetDesign,pick:(s:string)=>void,skip:boolean,library:boolean){
 performance.mark('room-start')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=library?1.13:1.28
 const kit=interior(),{scene}=kit,set=design(kit)
 // Batch opaque immovable millwork only. Pickable and articulated meshes retain their transforms.
 for(const material of [kit.wood,kit.gold,kit.dark,kit.hide]){
  const parts=scene.children.filter((m):m is T.Mesh=>m instanceof T.Mesh&&!(m instanceof T.InstancedMesh)&&m.material===material&&!m.name&&m.position.y<2.95)
  if(parts.length<2)continue
  const geometries=parts.map(m=>{m.updateMatrix();return (m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix)})
  const merged=mergeGeometries(geometries)
  scene.remove(...parts)
  scene.add(new T.Mesh(merged,material))
  for(const g of geometries)g.dispose()
  for(const m of parts)m.geometry.dispose()
 }
 kit.materials.chairs(library)
 performance.mark('room-built')
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const keyLight=new T.SpotLight(library?0xffedcc:0xffcf95,library?19:11,8,1.04,.85)
 keyLight.position.set(-1.83,2.55,-2.74)
 keyLight.target.position.set(0,.7,0)
 keyLight.castShadow=true;keyLight.shadow.mapSize.set(1024,1024)
 keyLight.shadow.normalBias=.006;keyLight.shadow.bias=-.00025;keyLight.shadow.radius=4
 scene.traverse(o=>{if(o instanceof T.Mesh&&!o.material.transparent){o.receiveShadow=true;o.castShadow=o.position.y<2.95}})
 scene.add(keyLight,keyLight.target)
 // A compact reflection source avoids rendering a second studio scene at startup.
 const env=document.createElement('canvas');env.width=256;env.height=128
 const ctx=env.getContext('2d')!
 ctx.fillStyle=library?'#94816d':'#66594b';ctx.fillRect(0,0,256,128)
 ctx.fillStyle='#30231b';ctx.fillRect(0,72,256,56)
 ctx.fillStyle=library?'#fffbee':'#b4dafa'
 for(let i=0;i<5;i++)ctx.fillRect(44+i*7,32,6,38)
 ctx.fillStyle='#ffdc99'
 for(const x of [8,126,218])ctx.fillRect(x,24,10,12)
 const probe=new T.CanvasTexture(env)
 probe.mapping=T.EquirectangularReflectionMapping;probe.colorSpace=T.SRGBColorSpace
 scene.environment=probe;scene.environmentIntensity=1.1
 const camera=new T.PerspectiveCamera(52,1,.025,30)
 const profile=quality(renderer),ray=new T.Raycaster()
 const state={key:'',lamp:true,tier:-1,skip,home:0}
 let x=0,y=0,tx=0,ty=0,drag=false,px=0,py=0,moved=0,last=0,id=0,k=0,active='',home=0
 const ctrl=new AbortController(),opts={signal:ctrl.signal}
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.85?74:49
  camera.updateProjectionMatrix();renderer.setPixelRatio(profile.scale);renderer.setSize(innerWidth,innerHeight,false)
 }
 const walk=roam(library,ctrl.signal)
 resize();window.addEventListener('resize',resize,opts)
 canvas.addEventListener('pointercancel',()=>{drag=false},opts)
 canvas.addEventListener('wheel',e=>{
  if(state.key)return
  e.preventDefault()
  const direction=new V(-Math.sin(x),0,-Math.cos(x)).multiplyScalar(T.MathUtils.clamp(e.deltaY*.006,-1.4,1.4))
  walk.go(camera.position.clone().add(direction))
 },{...opts,passive:false})
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag=true;px=e.clientX;py=e.clientY;moved=0},opts)
 canvas.addEventListener('pointermove',e=>{
  if(!drag)return
  tx+=(px-e.clientX)*.003;ty=T.MathUtils.clamp(ty+(py-e.clientY)*.003,-1.09,1.12);moved+=Math.abs(px-e.clientX)+Math.abs(py-e.clientY);px=e.clientX;py=e.clientY
 },opts)
 canvas.addEventListener('pointerup',e=>{
  drag=false;if(moved>6)return
  ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
  const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.name||h.object instanceof T.Mesh&&!h.object.material.transparent)
  if(hit?.object.name)pick(hit.object.name);else if(hit&&hit.point.y<.1)walk.tap(ray.ray)
 },opts)
 let tier=-1
 let revision=-1
 let rendered=''
 let begin=0
 const power=set.light.intensity
 function tick(now:number){
  id=requestAnimationFrame(tick)
  if(document.hidden||now-last<(profile.tier===0?32:14))return
  if(!begin)begin=now
  const dt=Math.min(.07,(now-last)/1000);last=now
  const still=isStill()
  if(tier!==state.tier){tier=state.tier;profile.set(tier);resize()}
  if(home!==state.home){home=state.home;x=y=tx=ty=0;walk.reset()}
  x=T.MathUtils.damp(x,tx,26,still?1:dt);y=T.MathUtils.damp(y,ty,26,still?1:dt)
  if(!active)active=state.key
  k=T.MathUtils.damp(k,state.key&&state.key===active?1:0,8,still?1:dt)
  if(k<.005)active=state.key
  const t=still?0:(now-begin)/1000
  if(Math.abs(set.light.intensity-(state.lamp?power:0))<.001)set.light.intensity=state.lamp?power:0
  const a=still||state.skip?1:T.MathUtils.smootherstep(t,0,2.35)
  camera.position.lerpVectors(set.start,set.seat,a)
  if(camera.aspect<.77)camera.position.z+=Math.min(.73,(.77-camera.aspect)*2.25)*a
  const walking=walk.update(camera.position,x,dt,!!state.key)
  camera.lookAt(set.aim)
  y=T.MathUtils.clamp(y,-1.09,1.12)
  canvas.toggleAttribute('data-walking',walking)
  if(walking||x||y)camera.rotation.set(y-.22,x,0,'YXZ')
  set.light.intensity=T.MathUtils.damp(set.light.intensity,state.lamp?power:0,10,dt)
  const frame=[camera.position.x,camera.position.y,camera.position.z,kit.version,kit.materials.revision,x,y,k,set.light.intensity,camera.aspect,tier,usePlayer.getState().status].join(',')
  if(still&&rendered===frame)return
  rendered=frame
  const shots:Record<string,number[]> = {
   Notebook:[-.38,1.34,.84,-.48,.82,.16],Laptop:[.56,1.23,.96,.46,1,-.1],
   Cup:[.08,1.1,.74,-.16,.86,.08],Receipt:[.08,1.32,.69,.03,.8,.28],
   Window:[-1.32,1.65,-.86,-1.45,1.54,-4],
   'Record player':[1.36,1.57,-1.2,1.44,1.16,-1.96],Headphones:[.62,1.22,.82,.84,.84,.2],
   'Writing desk':[.02,1.39,.93,-.13,.85,.06],Drawer:[.1,1.09,1.43,0,.65,.72]
  }
  const shot=shots[active]
  if(shot&&k>.001){
   const [a,b,c,d,e,f]=shot
   const start=camera.quaternion.clone()
   camera.position.lerp(new V(a,b,c),k)
   camera.lookAt(d,e,f)
   camera.quaternion.slerp(start,1-k)
   if(camera.aspect>1.2)camera.rotateY(-.134*k)
   else camera.rotateX(-.23*k)
  }
  kit.rain(t)
  set.animate(t,active,k,camera)
  if(revision!==kit.materials.revision||k>.005&&k<.995){
   renderer.shadowMap.needsUpdate=true;revision=kit.materials.revision
  }
  if(!canvas.dataset.ready)performance.mark('room-submit')
  renderer.render(scene,camera)
  if(!canvas.dataset.ready){
   performance.mark('room-rendered')
   canvas.dataset.ready='true'
   requestAnimationFrame(()=>performance.mark('room-next-frame'))
  }
  canvas.dataset.calls=String(renderer.info.render.calls)
  if(profile.sample(now))resize()
 }
 // Give HTML controls a paint and let Chrome parallelize shader linking when available.
 id=requestAnimationFrame(()=>{
  const start=()=>{if(!ctrl.signal.aborted)id=requestAnimationFrame(tick)}
  performance.mark('room-compile')
  void renderer.compileAsync(scene,camera).then(start,start)
 })
 return {state,step(distance:number){
  if(state.key||!canvas.dataset.ready)return
  state.skip=true
  walk.go(camera.position.clone().add(new V(Math.sin(x)*distance,0,Math.cos(x)*distance)))
 },dispose(){
  cancelAnimationFrame(id);ctrl.abort()
  scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.lightMap?.dispose();m.normalMap?.dispose();m.roughnessMap?.dispose();m.dispose()}}})
  kit.materials.dispose();keyLight.shadow.dispose();probe.dispose();renderer.dispose()
 }}
}
