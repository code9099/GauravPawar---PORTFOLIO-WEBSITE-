import {site} from './routes'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const V=T.Vector3
const tau=Math.PI*2
// Strip lights reflected in the lacquer and spun metal.
function studio(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=256
 const c=canvas.getContext('2d')!
 c.fillStyle='#302923';c.fillRect(0,0,512,256)
 for(const x of [30,110,225,316,430]){
  c.fillStyle='#fff9ed';c.fillRect(x,32,x%3?18:42,116)
  c.fillStyle='#ab927e';c.fillRect(x+24,70,5,110)
 }
 c.fillStyle='#b9a484';c.fillRect(0,167,512,12)
 const env=new T.CanvasTexture(canvas)
 env.mapping=T.EquirectangularReflectionMapping
 env.colorSpace=T.SRGBColorSpace
 return env
}
export function awards(refresh:()=>void,batch:(g:T.BufferGeometry,m:T.Material,p:T.Vector3)=>void){
 const add=(g:T.BufferGeometry,m:T.Material,p:T.Vector3)=>batch(g.index?g.toNonIndexed():g,m,p)
 const envMap=studio()
 // Soft contact under each foot and the document stack.
 function shadow(z:number,w:number,d:number){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')!
  c.filter='blur(6px)';c.fillRect(15,15,98,98)
  const map=new T.CanvasTexture(canvas)
  add(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,transparent:true,opacity:.8,depthWrite:false}),new V(0,.892,z))
 }
 shadow(4,.79,.64);shadow(-4.115,1.31,.38);shadow(-3.69,.78,.51)
 const gold=new T.MeshStandardMaterial({color:0xffc35b,metalness:.96,roughness:.225,envMap,envMapIntensity:1.68})
 const ebony=new T.MeshStandardMaterial({color:0x221e1c,metalness:.65,roughness:.115,envMap})
 const brass=new T.MeshStandardMaterial({color:0xb17a33,metalness:.65,roughness:.38,envMap})
 const box=(w:number,h:number,d:number)=>new RoundedBoxGeometry(w,h,d,2,.009)
 function face(lines:string[],round=false){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=round?768:512
  const ctx=canvas.getContext('2d')!
  const g=ctx.createLinearGradient(0,0,768,300)
  ;['#986126','#ffe297','#c28d3b','#ffe5a4','#a97029'].forEach((c,i)=>g.addColorStop(i/4,c))
  ctx.fillStyle=g;ctx.fillRect(0,0,768,768)
  ctx.fillStyle='#301908';ctx.textAlign='center'
  lines.forEach((s,i)=>{
   ctx.font='bold '+(round?(s==='LPL'?220:88):[73,159,53,43][i])+'px Georgia'
   ctx.fillText(s,384,round?[240,s==='BEST'?346:450,467][i]:[102,273,361,441][i],round?670:707)
  })
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return new T.MeshBasicMaterial({map})
 }
 const cup=(g:T.BufferGeometry,m:T.Material,y:number)=>add(g,m,new V(0,.895+y,4))
 cup(box(.54,.065,.44),ebony,.032)
 cup(box(.5,.025,.39),brass,.072)
 cup(box(.49,.018,.375),ebony,.09)
 cup(box(.47,.305,.36),ebony,.21)
 cup(box(.49,.023,.38),gold,.366)
 add(box(.429,.283,.012),brass,new V(0,1.105,4.181))
 add(new T.PlaneGeometry(.406,.265),face(['WINNER','LPL','2026–27','KavyaRang']),new V(0,1.105,4.188))
 function turn(profile:number[][],m:T.Material){
  cup(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),80),m,0)
 }
 turn([[0,.37],[.17,.38],[.17,.41],[.108,.43],[.069,.49],[.105,.55],[.198,.61],[.208,.64]],gold)
 turn([[.19,.62],[.223,.68],[.251,.82],[.267,.99],[.26,1.02]],ebony)
 turn([[.26,1],[.29,1.018],[.29,1.046],[.25,1.06],[.207,1.106],[.12,1.148],[.05,1.16],[0,1.165]],gold)
 for(const [y,r] of [[.41,.17],[.54,.107],[.64,.211],[1,.27],[1.08,.239],[1.12,.19],[1.15,.125]]){
  cup(new T.TorusGeometry(r,.014,10,64).rotateX(Math.PI/2),gold,y)
 }
 for(let i=0;i<12;i++){
  const a=tau*i/12
  for(const sign of [-1,1])add(new T.SphereGeometry(.013,10,8).scale(1,2.5,1),brass,new V(.265*Math.cos(a+.089*sign),1.883,4+.265*Math.sin(a+.089*sign)))
  add(new T.OctahedronGeometry(.032,1).scale(1,2.4,1),gold,new V(.26*Math.cos(a),1.867,4+.26*Math.sin(a)))
 }
 for(const s of [-1,1]){
  const curve=new T.CatmullRomCurve3([[.19,.61],[.32,.72],[.444,.94],[.422,1.068],[.327,1.064],[.312,.995],[.352,.979]].map(([x,y])=>new V(s*x,y,0)))
  cup(new T.TubeGeometry(curve,56,.027,12),gold,0)
  cup(new T.TubeGeometry(curve,56,.009,8).translate(0,0,.025),brass,0)
 }
 for(let i=0;i<20;i++){
  const a=i*tau/20
  cup(new T.SphereGeometry(.011,10,8).translate(.103*Math.cos(a),.103*Math.sin(a),.009),gold,1.256)
 }
 cup(new T.TorusGeometry(.093,.017,12,48),gold,1.256)
 const star=new T.Shape()
 for(let i=0;i<10;i++){
  const r=i%2?.039:.092
  star.lineTo(Math.sin(i*tau/10)*r,Math.cos(i*tau/10)*r)
 }
 cup(new T.ExtrudeGeometry(star,{depth:.018,bevelThickness:.005,bevelSize:.005,bevelSegments:2}),gold,1.256)

 // Rear display with a rail, striped ribbons and two engraved medallions.
 function ribbon(side:number){
  const g=new T.BoxGeometry(.022,.509,.008,4,32,1)
  const p=g.attributes.position
  for(let k=0;k<p.count;k++){
   const t=(p.getY(k)+.2545)/.509
   p.setZ(k,p.getZ(k)+.014*Math.sin(t*9)*Math.sin(t*Math.PI)+.002*Math.cos(p.getX(k)*300))
  }
  g.computeVertexNormals()
  return g.rotateZ(-side*.25).rotateX(-.17)
 }
 // Preserve the lettering exactly as photographed, including its uncertainty.
 const medalImage=new Image()
 const faces=new Map<number,T.CanvasTexture>()
 function medal(s:number){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  faces.set(s,map)
  return new T.MeshStandardMaterial({map,metalness:.42,roughness:.34,envMap,envMapIntensity:1.7})
 }
 medalImage.onload=()=>{
  for(const [s,map] of faces){
   const ctx=map.image.getContext('2d')!
   ctx.translate(128,128);ctx.rotate(.28)
   const r=s<0?32:30
   ctx.drawImage(medalImage,(s<0?186:290)-r,(s<0?830:777)-r,r*2,r*2,-128,-128,256,256)
   map.needsUpdate=true
  }
  refresh()
 }
 medalImage.src=site('gallery/15.png')
 const rear=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z=0)=>add(g,m,new V(x,.895+y,z-4))
 rear(box(1.03,.05,.26),ebony,0,.027,-.115)
 rear(box(1.05,.033,.04),gold,0,.85,-.08)
 for(const s of [-1,1]){
  rear(box(.034,.81,.04),ebony,s*.48,.445,-.1)
  const x=s*.227
  for(const side of [-1,1])for(const [j,color] of [0x811522,0xffefd6,0x182a62].entries()){
   rear(ribbon(side),new T.MeshStandardMaterial({color}),x+side*.064+(j-1)*.021,.608,-.032)
  }
  rear(new T.TorusGeometry(.032,.008,10,32),gold,x,.365,.015)
  rear(new T.CylinderGeometry(.167,.167,.038,72).rotateX(Math.PI/2),gold,x,.207,.026)
  rear(new T.TorusGeometry(.153,.009,10,72),brass,x,.207,.048)
  for(let i=0;i<48;i++){
   const a=tau*i/48
   rear(new T.SphereGeometry(.004,6,4),gold,x+.153*Math.sin(a),.207+.153*Math.cos(a),.057)
  }
  rear(new T.TorusGeometry(.137,.0025,8,72),gold,x,.207,.049)
  rear(new T.CircleGeometry(.145,72),medal(s),x,.207,.047)
 }
 const paper=new T.MeshStandardMaterial({color:0xeadcc0,roughness:.93})
 for(let i=0;i<6;i++){
  rear(box(.56,.005,.34).rotateY(.08*i-.2),i===0?ebony:paper,.015*i,.004+i*.006,.31)
 }
}
