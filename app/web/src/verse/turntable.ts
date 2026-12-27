import * as T from 'three'
import type {interior} from './interior'
import {artists} from '../knowledge/music'
import {usePlayer} from '../music/player'
import {isStill} from '../store'

export const spinning=()=>usePlayer.getState().status==='playing'
const labels:Record<string,string>={'seedhe-maut':'#e8703a','21-savage':'#c22f2b','taylor-swift':'#c99c74','olivia-rodrigo':'#b79ee9'}

// A belt-drive deck at real scale, in metres. The platter turns and the needle
// drops only while the embedded player reports that a song is running.
export function turntable({scene,map,mat,wood,dark,put,box,cyl,shadow,line}:ReturnType<typeof interior>,x:number,y:number,z:number){
 const name='Record player'
 const rubber=mat('#121212',.94),satin=mat('#1c1b19',.42,.25),alloy=mat('#b4b0a6',.27,.88)
 const sans='"DM Sans Variable",Arial,sans-serif',serif='"Instrument Serif",Georgia,serif'
 // One generous pick volume instead of many thin parts.
 const pick=put(new T.BoxGeometry(.5,.24,.4),rubber,x,y+.1,z,name);pick.visible=false
 shadow(x,y,z+.02,.72,.6);shadow(x,y+.001,z,.56,.45)
 for(const i of [-.185,.185])for(const j of [-.135,.135])cyl(x+i,y+.009,z+j,.021,.018,dark)
 box(x,y+.053,z,.45,.07,.35,wood,'',.009)
 box(x,y+.0895,z,.438,.004,.338,satin,'',.002)
 // Speed keys, pitch slot and a pilot lamp on the front edge.
 for(const i of [0,1])box(x-.197+i*.026,y+.094,z+.146,.02,.007,.012,alloy,'',.002)
 box(x+.19,y+.0925,z+.085,.009,.002,.1,dark,'',0)
 box(x+.19,y+.096,z+.078,.021,.007,.011,alloy,'',.002)
 const lamp=new T.MeshBasicMaterial({color:'#2c0f08'})
 put(new T.CylinderGeometry(.0035,.0035,.004,16),lamp,x-.142,y+.094,z+.146)

 const cx=x-.042,top=y+.0915
 const platter=new T.Group();platter.position.set(cx,top,z);platter.rotation.y=Math.PI/2+.16;scene.add(platter)
 const add=(g:T.BufferGeometry,m:T.Material|T.Material[],h:number,to:T.Object3D=platter)=>{const o=new T.Mesh(g,m);o.position.y=h;to.add(o);return o}
 add(new T.CylinderGeometry(.153,.149,.019,96),alloy,.0095)
 // Strobe dots on the rim make a slow turn readable from the table.
 const dots=new T.InstancedMesh(new T.BoxGeometry(.0024,.0028,.0012),dark,90),at=new T.Object3D()
 for(let i=0;i<90;i++){const a=i/90*Math.PI*2;at.position.set(Math.sin(a)*.1524,.0125,Math.cos(a)*.1524);at.rotation.y=a;at.updateMatrix();dots.setMatrixAt(i,at.matrix)}
 platter.add(dots)
 add(new T.CylinderGeometry(.1475,.1475,.003,72),rubber,.0205)
 // Slightly off-centre label and faint wear: a record someone actually plays.
 const face=(ink:string)=>map(c=>{
  c.fillStyle='#0d0d0f';c.fillRect(0,0,1024,1024)
  for(let r=196;r<500;r+=2.4){c.strokeStyle='rgba(255,255,255,'+(.03+.11*Math.abs(Math.sin(r*.31)*Math.sin(r*.077)))+')';c.lineWidth=1.2;c.beginPath();c.arc(512,512,r,0,7);c.stroke()}
  for(const r of [268,341,402,458]){c.strokeStyle='#040405';c.lineWidth=5;c.beginPath();c.arc(512,512,r,0,7);c.stroke()}
  c.strokeStyle='#ffffff0d';c.lineWidth=1;for(let i=0;i<9;i++){c.beginPath();c.arc(512+i*7,470,250+i*19,i*.8,i*.8+.5);c.stroke()}
  c.fillStyle=ink;c.beginPath();c.arc(515,510,172,0,7);c.fill()
  c.fillStyle='#1a120d';c.textAlign='center';c.font='italic 62px '+serif;c.fillText('On repeat',515,446);c.font='600 30px sans-serif';c.fillText('33⅓',515,618)
  c.beginPath();c.arc(512,512,9,0,7);c.fill()
 })
 const vinyl=new T.MeshStandardMaterial({map:face('#ffce48'),roughness:.46,metalness:0,envMapIntensity:.3})
 add(new T.CylinderGeometry(.1505,.1505,.0028,96),[mat('#0c0c0d',.4),vinyl,rubber],.0236)
 add(new T.CylinderGeometry(.0032,.0036,.012,16),alloy,.03)

 const px=x+.163,pz=z-.104
 cyl(px,top+.006,pz,.036,.012,alloy);cyl(px,top+.022,pz,.0165,.026,dark)
 const arm=new T.Group();arm.position.set(px,top+.041,pz);arm.rotation.order='YXZ';scene.add(arm)
 const rod=(g:T.BufferGeometry,m:T.Material,zz:number,turn=true)=>{const o=add(g,m,0,arm);o.position.z=zz;if(turn)o.rotation.x=Math.PI/2;return o}
 rod(new T.CylinderGeometry(.0042,.0042,.245,16),alloy,.088)
 rod(new T.CylinderGeometry(.0155,.0155,.031,32),alloy,-.052)
 rod(new T.BoxGeometry(.017,.008,.034),dark,.219,false)
 const stylus=rod(new T.BoxGeometry(.011,.011,.016),mat('#c93f22',.5),.221,false);stylus.position.y=-.008
 // Finger lift and arm rest.
 line([px+.002,top+.0335,pz+.128],[px+.002,top-.002,pz+.128],.0035,dark)
 box(px+.002,top+.0345,pz+.128,.016,.004,.007,dark,'',0)

 // Records waiting their turn, one sleeve per artist in the shared catalogue.
 const bx=x+.43
 shadow(bx,y,z,.56,.42)
 for(const j of [-.098,.098])box(bx,y+.075,z+j,.35,.13,.012,wood)
 for(const i of [-.169,.169])box(bx+i,y+.075,z,.012,.13,.196,wood)
 box(bx,y+.012,z,.33,.012,.19,wood)
 // The same original sleeves as On Repeat, simplified for canvas. New artists get a plain card.
 const art:Record<string,(c:CanvasRenderingContext2D)=>void>={
  'seedhe-maut'(c){c.fillStyle='#15110e';c.fillRect(0,0,1024,1024);c.translate(20,560);c.rotate(-.12);c.fillStyle='#f3e6d2';c.font='900 278px '+sans;c.fillText('SEEDHE',0,-70,1010);c.fillStyle='#e8703a';c.font='900 390px '+sans;c.fillText('MAUT',0,240,1010);c.strokeStyle='#15110eaa';c.lineWidth=4;for(let i=-9;i<9;i++){c.beginPath();c.moveTo(-60,i*48);c.lineTo(1100,i*48-60);c.stroke()}},
  '21-savage'(c){c.fillStyle='#33373a';c.fillRect(0,0,1024,1024);c.fillStyle='#131416';c.font='850 1010px '+sans;c.fillText('21',-70,1010);c.fillStyle='#d9dadb';c.font='640 62px '+sans;c.fillText('S A V A G E',570,140);c.fillStyle='#c22f2b';c.fillRect(930,196,11,410)},
  'taylor-swift'(c){c.fillStyle='#efe2cb';c.fillRect(0,0,1024,1024);c.strokeStyle='#b98f68';c.lineWidth=6;c.strokeRect(72,72,880,880);c.fillStyle='#5a3a2a';c.font='italic 300px '+serif;c.fillText('Taylor',150,430);c.fillStyle='#8b5237';c.fillText('Swift',400,690)},
  'olivia-rodrigo'(c){c.fillStyle='#7a5cc0';c.fillRect(0,0,1024,1024);c.fillStyle='#c9b6ee';c.beginPath();c.moveTo(260,0);c.lineTo(1024,0);c.lineTo(1024,430);c.fill();c.textAlign='center';c.font='800 150px '+sans;['olivia','rodrigo'].forEach((w,row)=>[...w].forEach((l,i)=>{const x=(row?122:160)+i*(row?130:140),y=400+row*220+(i%2)*14;c.fillStyle=i%2?'#1c1530':'#f8f3ea';c.fillRect(x-58,y-140,116,180);c.fillStyle=i%2?'#f8f3ea':'#1c1530';c.fillText(l,x,y)}))}
 }
 const card=(index:number)=>{
  const {id,name:title}=artists[index]
  return new T.MeshStandardMaterial({roughness:.82,map:map(art[id]??(c=>{c.fillStyle='#e7dcc4';c.fillRect(0,0,1024,1024);c.fillStyle='#172241';c.font='800 170px '+sans;title.split(' ').forEach((w,i)=>c.fillText(w,80,300+i*180,860))}))})
 }
 artists.forEach((a,i)=>{
  const sleeve=put(new T.BoxGeometry(.313,.313,.005),card(i),bx+(i%2?.004:-.003),y+.178,z+.066-i*.031,name)
  sleeve.rotation.set(-.1-.022*i,0,i%2?.012:-.009);sleeve.userData.artist=a.id
 })
 for(let i=0;i<4;i++)put(new T.BoxGeometry(.313,.313,.004),mat(['#4a2d22','#d8cdb6','#24322d','#6a5a48'][i],.85),bx,y+.176,z-.06-i*.007).rotation.x=-.19

 let before=0,swing=0,drop=0
 let ink=''
 return (t:number)=>{
  const still=isStill(),on=spinning(),dt=Math.min(.1,Math.max(0,t-before));before=t
  // Arrive at the groove first, then lower. Reverse on the way home.
  const go=(from:number,to:number,rate:number)=>still?to:T.MathUtils.damp(from,to,rate,dt)
  swing=go(swing,on||drop>.04?1:0,4.2)
  drop=go(drop,on&&swing>.96?1:0,7)
  if(on&&!still)platter.rotation.y-=3.49*dt
  arm.rotation.y=-.53*swing
  arm.rotation.x=.006+.026*drop
  lamp.color.set(on?'#ff9a4d':'#2c0f08')
  const {artist}=usePlayer.getState(),next=labels[artist]??'#ffce48'
  if(on&&ink!==next){ink=next;vinyl.map?.dispose();vinyl.map=face(ink)}
 }
}
