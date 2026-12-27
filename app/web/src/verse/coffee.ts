import * as T from 'three'
import {V,type SetDesign} from './interior'
import {turntable} from './turntable'
export const coffee:SetDesign=kit=>{
 const {scene,hide,map,mat,wood,gold,dark,paper,box,cyl,put,shadow,windowPane,line,glow}=kit
 windowPane(false)
 const deck=turntable(kit,1.33,1.08,-1.96)
 const leather=hide,cream=mat('#d6c5a3',.27),black=mat('#141719',.32)
 const script=(lines:string[],base:string,ink:string)=>new T.MeshBasicMaterial({map:map(c=>{
  c.fillStyle=base;c.fillRect(0,0,1024,1024);c.fillStyle=ink;c.textAlign='center'
  lines.forEach((text,i)=>{
   c.font=(i===0?'italic ':'')+Math.min(166,475/lines.length)+'px Georgia'
   c.fillText(text,512,(i+1)*1024/(lines.length+1)+70,875)
  })
 })})
 box(1.35,1.99,-2.86,1.08,1.08,.09,wood)
 put(new T.PlaneGeometry(1.01,1.01),script(['Coffee','Espresso    /    Filter','Cappuccino','Masala chai'],'#162920','#ecdabe'),1.35,1.99,-2.804)
 for(let j=0;j<3;j++){
  box(3,1.24+j*.5,-2.75,1.36,.045,.44,wood)
  for(let i=0;i<5;i++){
   const x=2.48+i*.235,h=.19+.07*Math.sin(i+j)
   cyl(x,1.26+j*.5+h/2,-2.66,.071,h,i%3?cream:gold)
   cyl(x,1.27+j*.5+h,-2.66,.074,.024,dark)
  }
 }
 box(2.4,1.3,-1.94,.78,.43,.48,black,'',.045)
 for(const x of [2.19,2.57]){
  box(x,1.39,-1.66,.18,.075,.16,gold)
  cyl(x,1.33,-1.61,.047,.08,gold)
  line([x,1.32,-1.6],[x+.113,1.32,-1.46],.015,black)
  line([x,1.45,-1.71],[x,1.45,-1.68],.029,cream)
  cyl(x,1.19,-1.61,.053,.106,cream,'',.039)
  cyl(x,1.244,-1.61,.047,.002,dark)
  for(let i=-5;i<=5;i++)box(x+i*.027,1.136,-1.62,.005,.003,.19,gold)
  cyl(x,1.52,-1.9,.11,.018,gold)
  cyl(x,1.605,-1.9,.083,.16,black,'',.056)
  cyl(x,1.69,-1.9,.09,.013,gold)
  box(x,1.11,-1.62,.36,.05,.24,dark)
 }
 box(2,.52,-2,3.5,1,.65,wood)
 box(2,1.035,-2,3.6,.09,.73,dark)
 for(let i=0;i<35;i++)box(.3+i*.1,.523,-1.663,.076,.892,.04,wood)
 for(const y of [.096,.973])box(2,y,-1.627,3.5,.023,.038,gold)
 shadow(2,.026,-1.77,5.3,1.45)
 line([.41,2.68,-2.58],[3.59,2.68,-2.58],.013,gold)
 for(const x of [.43,3.57])line([x,2.68,-2.58],[x,2.68,-2.97],.016,gold)
 const bar=new T.PointLight(0xffdfaa,2.3,3)
 bar.position.set(1.9,2.17,-1.64);scene.add(bar)
 const diffuser=glow('#ffdfa0')
 for(const x of [-2.55,0]){
  box(x,.164,-1.15,1.67,.28,.6,wood)
  shadow(x,.026,-1.15,2.2,1.18)
  box(x,.42,-1.15,1.75,.27,.67,leather,'',.095)
  for(let i=-3;i<=3;i++)box(x+i*.245,.94,-1.48,.249,.9,.2,leather,'',.073)
  const z=x===0?0:-.4
  box(x,.75,z,1.93,.086,1.2,wood,'',.024)
  cyl(x,.052,z,.36,.05,dark)
  cyl(x,.39,z,.13,.73,dark)
  line([x,3.5,z],[x,2.17,z],.009,dark,'Lamp')
  cyl(x,2.1,z,.072,.22,gold,'Lamp',.255)
  cyl(x,1.986,z,.238,.012,x?glow('#ffdfa0'):diffuser,'Lamp')
  cyl(x,1.992,z,.258,.018,gold,'Lamp')
  cyl(x,2.237,z,.046,.069,dark,'Lamp')
  shadow(x,.026,z,1.4,1.38)
  cyl(x,.107,z,.157,.062,gold)
  const bulb=new T.PointLight(0xffbd78,x?2:3.1,4)
  bulb.position.set(x,1.91,z);scene.add(bulb)
  if(!x)bulb.name='key'
 }
 const light=scene.getObjectByName('key') as T.Light
 const wisps:T.Mesh[]=[]
 const vapor=new T.MeshBasicMaterial({map:map(c=>{
  const g=c.createRadialGradient(512,512,0,512,512,510);g.addColorStop(0,'#ffffff23');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,1024,1024)
 }),transparent:true,depthWrite:false})
 for(const [x,z] of [[-.16,.08],[.13,-.32]]){
  shadow(x,.794,z,.43,.36);shadow(x+.063,.795,z+.03,.42,.24)
  const pottery=(profile:number[][])=>put(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),72),cream,x,.794,z,'Cup')
  pottery([[0,0],[.077,0],[.119,.013],[.123,.017],[.119,.02],[.071,.011],[0,.011]])
  pottery([[0,.011],[.039,.011],[.043,.015],[.044,.022],[.061,.035],[.073,.061],[.078,.096],[.079,.12],[.077,.122],[.073,.12],[.071,.09],[.06,.052],[0,.041]])
  const brew=map(c=>{
   const g=c.createRadialGradient(500,540,80,512,512,515)
   g.addColorStop(0,'#532713');g.addColorStop(.76,'#944917');g.addColorStop(1,'#edb575')
   c.fillStyle=g;c.fillRect(0,0,1024,1024)
   c.fillStyle='#ffeac1'
   for(let j=0;j<8;j++)for(const side of [-1,1]){
    c.beginPath();c.ellipse(512+side*(136-j*13),310+j*52,121-j*12,23,side*.45,0,7);c.fill()
   }
  })
  put(new T.CircleGeometry(.073,64),new T.MeshStandardMaterial({map:brew,roughness:.24}),x,.904,z,'Cup').rotation.x=-Math.PI/2
  put(new T.TorusGeometry(.032,.0075,16,40),cream,x+.084,.864,z,'Cup').scale.x=.91
  for(let i=0;i<6;i++)wisps.push(put(new T.PlaneGeometry(.11,.17),vapor,x,1,z,'Cup'))
 }
 const journal=box(-.47,.8,.19,.32,.009,.42,mat('#183329'),'Notebook')
 journal.rotation.y=.23
 const cover=box(-.47,.841,.19,.32,.005,.42,mat('#203d31'),'Notebook')
 cover.rotation.y=.23
 box(-.47,.821,.19,.315,.034,.421,paper,'Notebook').rotation.y=.23
 line([-.37,.854,.3],[-.48,.854,.06],.009,black,'Notebook')
 line([-.37,.854,.3],[-.36,.854,.32],.006,gold,'Notebook')
 line([-.48,.854,.06],[-.46,.854,.104],.01,gold,'Notebook')
 const axis=new V(Math.sin(.23),0,Math.cos(.23))
 const offset=new V(.16,0,0).applyAxisAngle(new V(0,1,0),.23)
 const pivot=cover.position.clone().sub(offset)
 const pens=scene.children.slice(-3)
 for(const pen of pens){pen.userData.rest=pen.position.clone();pen.userData.initial=pen.quaternion.clone()}
 box(.033,.797,.28,.13,.005,.25,paper,'Receipt').rotation.y=-.16
 put(new T.PlaneGeometry(.124,.24),script(['TABLE 02','Flat white','Espresso','—','Thank you'],'#ede1bc','#352820'),.033,.801,.28,'Receipt').rotation.set(-Math.PI/2,.0,-.16)
 const sign=put(new T.PlaneGeometry(.274,.105),script(['Reserved','02'],'#d7b577','#33221a'),-.42,.86,-.26,'Conversation')
 box(-.42,.804,-.26,.29,.022,.068,gold,'Conversation')
 shadow(-.68,.794,-.195,.34,.43)
 for(let i=0;i<3;i++)box(-.68,.797+i*.004,-.195,.18,.004,.27,paper).rotation.y=.2+i*.044
 put(new T.RingGeometry(.064,.067,64),new T.MeshBasicMaterial({color:0x250f07,transparent:true,opacity:.32}),-.203,.795,.347).rotation.x=-Math.PI/2
 const lid=box(.47,1.016,-.175,.56,.39,.024,black,'Laptop')
 box(.47,.808,.016,.56,.027,.39,black,'Laptop')
 const keys=new T.InstancedMesh(new T.BoxGeometry(.031,.005,.026),mat('#424141'),70)
 keys.name='Laptop'
 for(let i=0;i<70;i++)keys.setMatrixAt(i,new T.Matrix4().makeTranslation(.245+i%14*.035,.824,-.117+.034*Math.floor(i/14)))
 scene.add(keys)
 box(.47,.823,.117,.196,.002,.109,mat('#282929'),'Laptop')
 const monitor=put(new T.PlaneGeometry(.53,.35),new T.MeshBasicMaterial({map:map(c=>{
  c.fillStyle='#111e21';c.fillRect(0,0,1024,1024);c.fillStyle='#fff4dc';c.font='95px Georgia';c.fillText('AnytimeLLM',80,260)
  c.font='45px monospace';c.fillStyle='#9fcab2';['01   WhatsApp','02   Retrieval','03   Human handoff'].forEach((s,i)=>c.fillText(s,80,500+i*110))
 })}),.47,1.016,-.16,'Laptop')
 shadow(.47,.794,0,.99,.68);shadow(.08,.795,.29,.26,.35);shadow(-.48,.794,.19,.61,.65)
 return {start:new V(.84,1.63,2.28),seat:new V(0,1.4,1.37),aim:new V(0,1.01,-.25),light,
 animate(t,key,k){
  deck(t)
  diffuser.color.set('#ffdfa0').multiplyScalar(.08+.3*light.intensity)
  sign.rotation.x=-.14+(key==='Conversation'?.1*k:0)
  wisps.forEach((o,i)=>{const f=(t*.43+i/6)%1;o.position.y=.96+f*.25;o.position.x=(i<6?-.16:.13)+Math.sin(f*6+t)*.018;o.scale.setScalar(Math.sin(f*Math.PI)*(key==='Cup'?1+k:1))})
  const angle=key==='Notebook'?k*1.75:0
  cover.rotation.order='YXZ'
  cover.rotation.z=angle
  for(const pen of pens){
   pen.position.copy(pen.userData.rest).sub(pivot).applyAxisAngle(axis,angle).add(pivot)
   pen.quaternion.setFromAxisAngle(axis,angle).multiply(pen.userData.initial)
  }
  cover.position.copy(pivot).add(offset.clone().applyAxisAngle(axis,angle))
  const tilt=key==='Laptop'?-.16*k:0
  lid.rotation.x=monitor.rotation.x=tilt
  lid.position.set(.47,.821+.195*Math.cos(tilt),-.175+.195*Math.sin(tilt))
  monitor.position.copy(lid.position).add(new V(0,0,.015).applyAxisAngle(new V(1,0,0),tilt))
 }}
}
