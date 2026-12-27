import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import hang from './hang.json'
import {awards} from './awards'
import photos from '../knowledge/photos.json'
import {site} from './routes'

export const tables=[4,-4]
const pi=Math.PI
const V=T.Vector3
// Walk clockwise, returning to the entrance on the opposite wall.
export const prints=[...hang.slice(0,6),...hang.slice(12),...hang.slice(6,12).reverse()].map(({wall,c,id,w,h})=>{
 const yaw=wall==='left'?pi/2:wall==='right'?-pi/2:0
 const center=new V(yaw?-Math.sign(yaw)*4:c,1.58,yaw?c:-10)
 const normal=new V(Math.sin(yaw),0,Math.cos(yaw))
 const original=photos[id-1]??{id:'15',chapter:'KavyaRang',title:'The night we won',caption:'LPL trophy and medals',full:'gallery/15.png'}
 return {center,normal,yaw,w,h,photo:{...original,full:'gallery/'+original.id+(id===15?'.png':'.jpeg')}}
})

export const exhibits=[...prints,...tables.map((z,i)=>({
 center:new V(0,1.6,z),normal:new V(0,0,1),yaw:0,w:1,
 photo:{...prints.find(p=>p.photo.id==='15')!.photo,title:i?'The LPL medals':'Literature Premier League'}
}))]

function linen(seed:number){
 const geometry=new T.PlaneGeometry(1,1,160,40)
 const pos=geometry.attributes.position
 const tones=[]
 for(let j=0;j<=40;j++)for(let i=0;i<=160;i++){
  const a=i*pi/80, t=Math.max(0,(j-12)/28)
  const angle=a+.033*Math.sin(7*a+seed)*t
  const wave=Math.sin(19*a+seed+1.3*Math.sin(5*a)+t*.54)
  const fold=.059*wave+.021*Math.sin(37*a+t+seed)+.008*Math.cos(56*a+2*t)+.018*Math.cos(9*a-seed)
  const radius=.67*Math.min(1,j/12)+.11*t+fold*Math.pow(t,.71)
  const drop=.46+.088*Math.sin(4*a+seed)+.029*Math.cos(7*a)+.018*wave
  const shade=j<=12?(1.92-.6*(j/12)**2)*(.23+.77*Math.min(1,(j/8)**3)):1+.49*wave*t-.28*t
  tones.push(shade,shade,shade)
  pos.setXYZ(j*161+i,Math.cos(angle)*radius,.89-t*drop-.008*Math.sin(3*a)*t,-Math.sin(angle)*radius)
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 geometry.computeVertexNormals()
 return geometry
}

export function build(scene:T.Scene,refresh:()=>void,progress:(n:number)=>void){
 const loading=new T.LoadingManager()
 loading.onProgress=(_,n,total)=>progress(Math.round(n*100/total))
 const loader=new T.TextureLoader(loading)
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 const targets:T.Mesh[]=[]
 function texture(path:string){
  const map=loader.load(site(path),refresh,undefined,refresh)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
 }
 const weave=loader.load(site('gallery/weave.webp'),refresh)
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(10,3)
 const grain=loader.load(site('gallery/grain.webp'),refresh)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.repeat.set(6,3)
 const basic=(color:string)=>new T.MeshBasicMaterial({color})
 const metal=(color:string)=>new T.MeshStandardMaterial({color,roughness:.57,metalness:.22})
 const black=metal('#1b1917'),steel=metal('#393631'),iron=metal('#282522')
 const glass=new T.MeshPhongMaterial({color:0x12100e,specular:0xffedcc,shininess:24,transparent:true,opacity:.046,depthWrite:false})
 const brassEdge=basic('#78654c')
 const cream=basic('#f1e3cc'),lamp=basic('#ffebca'),rim=metal('#171411')
 const add=(g:T.BufferGeometry,m:T.Material,p:T.Vector3,q=new T.Quaternion())=>{
  g.applyQuaternion(q).translate(p.x,p.y,p.z)
  if(!batches.has(m))batches.set(m,[])
  batches.get(m)!.push(g)
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material=black)=>add(new T.BoxGeometry(w,h,d),m,new V(x,y,z))
 function pipe(a:T.Vector3,b:T.Vector3,r:number,m:T.Material,n=12){
  const dir=b.clone().sub(a)
  add(new T.CylinderGeometry(r,r,dir.length(),n),m,a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
 }
 function spot(at:T.Vector3,aim:T.Vector3){
  const dir=aim.clone().sub(at).normalize()
  const end=(s:number)=>at.clone().addScaledVector(dir,s)
  pipe(at,at.clone().add(new V(0,.22,0)),.026,steel)
  pipe(end(-.08),end(.23),.098,iron,24)
  pipe(end(.19),end(.24),.105,steel,24)
  pipe(end(.24),end(.243),.088,lamp,24)
 }
 const light=new T.DirectionalLight(0xffdfbf,1.54)
 light.position.set(-3,4,6)
 const bounce=new T.DirectionalLight(0xffe7cb,.64)
 bounce.position.set(4,-2,-3)
 scene.add(light,bounce,new T.AmbientLight(0xffefdc,.45))
 for(const [i,name] of ['rear','left','front','right','floor'].entries()){
  const floor=i===4, side=i%2,width=side?20:8
  const mat=new T.MeshStandardMaterial({emissiveMap:texture('gallery/'+name+'.webp'),emissive:0xffffff,
   color:floor?0x171410:0x0a0908,roughness:floor?.77:.94,bumpMap:grain,bumpScale:.0017,roughnessMap:floor?grain:null})
  const surface=new T.Mesh(new T.PlaneGeometry(width,floor?20:4),mat)
  if(floor)surface.rotation.x=-pi/2
  else{
   surface.rotation.y=i*pi/2
   surface.position.set([0,-4,0,4][i],2,[-10,0,10,0][i])
   box(surface.position.x,.053,surface.position.z,side?.06:8,.106,side?20:.06)
   box(surface.position.x,3.88,surface.position.z,side?.17:8,.25,side?20:.17)
  }
  scene.add(surface)
 }
 box(0,4.07,0,8,.14,20,basic('#0a0908'))
 for(let z=-10;z<=10;z+=1.25){
  box(0,3.92,z,8,.14,.08)
  box(0,3.85,z,8,.017,.19,iron)
  box(0,3.74,z,2.55,.026,.04,steel)
  if(z%5===0){
   box(0,3.79,z,8,.22,.14)
   box(0,3.67,z,8,.025,.26,iron)
  }
 }
 for(const sign of [-1,1]){
  for(const z of [-9.88,9.88,0]){
   box(sign*3.94,2,z,.16,4,.21,black)
   box(sign*3.92,2,z,.18,4,.12,iron)
  }
  for(const x of [1.1,1.49,2.65,3.5])box(x*sign,3.73,0,.065,.08,20,iron)
  for(let i=0;i<4;i++){
   const x=sign*(1.8+i*.115)
   pipe(new V(x,3.84,-10),new V(x,3.84,10),i?.026:.076,steel)
  }
  pipe(new V(.79*sign,3.82,-10),new V(.79*sign,3.82,10),.122,iron,24)
  for(let i=0;i<100;i++)box(1.29*sign,3.75,i*.2-10,.39,.019,.032,iron)
 }
 box(0,3.83,0,.91,.31,20,iron)
 box(0,3.73,-8.65,6,.07,.07)
 for(const z of [-8,-4,0,4,8]){
  box(0,3.65,z,1.02,.105,.96,steel)
  for(let i=0;i<16;i++)box(0,3.59,z-.39+i*.05,.88,.032,.029,black)
  for(const x of [-.45,.45])box(x,3.76,z,.032,.21,3.99,steel)
 }
 for(const [index,{center,normal,w,h,photo,yaw}] of prints.entries()){
  const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw)
  const at=(d:number)=>center.clone().addScaledVector(normal,d)
  spot(at(1.35).setY(3.52),center)
  add(new RoundedBoxGeometry(w+.31,h+.31,.068,1,.008),rim,at(.038),q)
  add(new T.BoxGeometry(w+.25,h+.25,.005),cream,at(.073),q)
  add(new T.BoxGeometry(w+.018,h+.018,.001),brassEdge,at(.076),q)
  const art=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(photo.id==="15"?"gallery/lpl-small.webp":photos[Number(photo.id)-1].thumb)}))
  art.position.copy(at(.077))
  art.quaternion.copy(q)
  art.userData.photo=photo.id;art.userData.index=index
  scene.add(art)
  add(new T.PlaneGeometry(w+.23,h+.23),glass,at(.079),q)
  targets.push(art)
  const card=document.createElement('canvas')
  card.width=512;card.height=154
  const ctx=card.getContext('2d')!
  ctx.fillStyle='#c2b6a3';ctx.fillRect(0,0,512,154)
  ctx.fillStyle='#211912';ctx.font='bold 22px sans-serif';ctx.fillText(photo.id+'    /    '+photo.chapter.toUpperCase(),24,54)
  ctx.font='32px Georgia';ctx.fillText(photo.title,24,111,460)
  const map=new T.CanvasTexture(card);map.colorSpace=T.SRGBColorSpace
  add(new T.PlaneGeometry(.32,.096),new T.MeshBasicMaterial({map}),at(.008).add(new V(w/2-.04,-h/2-.285,0).applyQuaternion(q)),q)
 }
 const trophy=new T.Group()
 trophy.position.set(0,.895,4)
 scene.add(trophy)
 const cupParts=new Map<T.Material,T.BufferGeometry[]>()
 awards(refresh,(g,m,p)=>{
  if(p.z<3||p.y<.895){add(g,m,p);return}
  g.translate(p.x,p.y-.895,p.z-4)
  if(!cupParts.has(m))cupParts.set(m,[])
  cupParts.get(m)!.push(g)
 })
 for(const [m,parts] of cupParts){
  trophy.add(new T.Mesh(mergeGeometries(parts),m))
  parts.forEach(g=>g.dispose())
 }
 for(const z of tables){
  const proxy=new T.Mesh(new T.BoxGeometry(1,z>0?1.38:.93,.51),new T.MeshBasicMaterial({visible:false}))
  proxy.position.set(0,z>0?1.57:1.34,z)
  proxy.userData.index=targets.length
  scene.add(proxy);targets.push(proxy)
  spot(new V(0,3.45,z+.7),new V(0,.89,z))
  pipe(new V(0,0,z),new V(0,.87,z),.235,black,48)
  pipe(new V(0,0,z),new V(0,.047,z),.46,iron,48)
  pipe(new V(0,.82,z),new V(0,.88,z),.65,black,64)
  const cloth=new T.Mesh(linen(z),new T.MeshStandardMaterial({vertexColors:true,color:0x96391e,roughness:.89,bumpMap:weave,bumpScale:.002,side:T.DoubleSide}))
  cloth.position.z=z;scene.add(cloth)
 }
 for(const [mat,parts] of batches){
  scene.add(new T.Mesh(mergeGeometries(parts),mat))
  parts.forEach(g=>g.dispose())
 }
 return {targets,trophy}
}
