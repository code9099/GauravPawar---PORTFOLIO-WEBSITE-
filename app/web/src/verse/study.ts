import * as T from 'three'
import {books} from '../knowledge/catalog'
import {V,type SetDesign} from './interior'
export const study:SetDesign=({scene,box,cyl,mat,gold,paper,dark,wood,line,shadow,windowPane,glow,map,put})=>{
 windowPane(true)
 const leather=mat('#4b2317',.42)
 const cloth=mat('#304133')
 const palette=['#573020','#5a1b13','#173530','#82603b','#342a23','#272e35','#766744']
 let seed=721
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const binding=new T.BoxGeometry(1,1,1,6,1,1)
 const vertices=binding.attributes.position
 for(let i=0;i<vertices.count;i++)if(vertices.getZ(i)>0)vertices.setZ(i,.5+.024*(1-4*vertices.getX(i)**2))
 binding.computeVertexNormals()
 const volumes=new T.InstancedMesh(binding,mat('#ffffff',.53),1800)
 let bands=0
 const pages=new T.InstancedMesh(new T.BoxGeometry(),paper,1800)
 const stripes=new T.InstancedMesh(new T.BoxGeometry(),gold,4000)
 const dummy=new T.Object3D()
 let count=0
 const covers:ReturnType<typeof box>[]=[]
 const spines:ReturnType<typeof box>[]=[]
 function shelf(x:number,z:number,yaw:number){
  const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),yaw)
  const at=(u:number,h:number,d:number)=>new V(u,h,d).applyQuaternion(q).add(new V(x,0,z))
  function board(u:number,y:number,d:number,w:number,h:number,depth:number){
   const p=at(u,y,d);box(p.x,y,p.z,w,h,depth,wood).rotation.y=yaw
  }
  board(0,1.7,-.16,1.16,3.4,.04)
  for(const u of [-.58,.58])board(u,1.7,0,.065,3.4,.42)
  for(let j=0;j<8;j++){
   const base=.13+.414*j+(j%2?.018:0)
   board(0,base,0,1.16,.048,.41)
   board(0,base-.014,.209,1.14,.031,.016)
   let u=x===.79&&j===3?-.26:-.535
   while(u<.48){
    const w=.039+.051*random(),h=.205+random()*.148,d=.21+.08*random()
    if(u+w>.54)break
    const forward=.118+random()*.039+(j===4&&u>.27&&u<.35?.055:0)
    const p=at(u+w/2,base+.024+h/2,forward-d/2)
    dummy.position.copy(p);dummy.rotation.y=yaw;dummy.scale.set(w-.003,h,d);dummy.updateMatrix()
    volumes.setMatrixAt(count,dummy.matrix)
    dummy.position.copy(at(u+w/2,base+.024+h,forward-d*.5))
    dummy.scale.set(w-.012,.002,d-.024);dummy.updateMatrix()
    pages.setMatrixAt(count,dummy.matrix)
    volumes.setColorAt(count,new T.Color(palette[Math.floor(random()*palette.length)]))
    const ornate=random()>.54
    for(let i=0;ornate&&i<2;i++){
     dummy.position.copy(at(u+w/2,base+.024+(i?h-.044:.037),forward+d*.021))
     dummy.scale.set(w-.009,.004,.003);dummy.updateMatrix();stripes.setMatrixAt(bands++,dummy.matrix)
    }
    count++;u+=w
   }
  }
  board(0,3.34,0,1.19,.06,.45)
  board(0,3.44,0,1.24,.105,.48)
 }
 for(let i=0;i<3;i++)shelf(.79+i*1.19,-2.7,0)
 for(let i=0;i<4;i++)shelf(3.72,-1.93+i*1.19,-Math.PI/2)
 pages.count=count;scene.add(pages);volumes.count=count;stripes.count=bands;scene.add(volumes,stripes)
 for(const x of [2.05,2.54])line([x,0,-1.64],[x,3.26,-2.49],.035,wood)
 for(let i=1;i<11;i++)box(2.3,i*.28,-1.64-i*.073,.48,.045,.105,wood)
 const weave=map(c=>{
  c.fillStyle='#6b3223';c.fillRect(0,0,1024,1024)
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   c.save();c.translate(32+64*i,32+64*j);c.rotate(Math.PI/4)
   c.strokeStyle=(i+j)%2?'#b88956':'#283936';c.lineWidth=5
   c.strokeRect(-17,-17,34,34);c.strokeRect(-5,-5,10,10);c.restore()
  }
  for(let i=0;i<5;i++){const a=8+i*9;c.strokeStyle=i%2?'#263835':'#cca477';c.lineWidth=6;c.strokeRect(a,a,1024-2*a,1024-2*a)}
 })
 box(0,.04,.2,3.6,.023,3.15,new T.MeshStandardMaterial({map:weave,roughness:1}))
 shadow(0,.053,0,3.25,1.73)
 box(0,.68,-.36,1.93,.135,.073,wood)
 for(const x of [-.95,.95]){
  box(x,.68,0,.082,.14,.74,wood)
  for(const z of [-.36,.36])shadow(x,.053,z,.44,.38)
 }
 for(let i=0;i<3;i++)for(const s of [-1,1])box(0,.053,.2+s*(1.53-i*.055),3.55,.002,.015,gold)
 box(0,.77,0,2.23,.105,1.04,wood,'Writing desk',.024)
 for(const x of [-.95,.95])for(const z of [-.36,.36]){
  cyl(x,.39,z,.078,.69,wood,'',.052)
  cyl(x,.17,z,.066,.058,gold)
 }
 const drawer=box(0,.622,.23,.89,.179,.55,wood,'Drawer')
 const pull=cyl(0,.625,.53,.028,.068,gold,'Drawer');pull.rotation.x=Math.PI/2
 box(0,.827,.03,1.19,.008,.78,cloth,'Writing desk')
 const journal=box(-.54,.834,-.037,.28,.006,.39,leather,'Writing desk')
 journal.rotation.y=-.14
 box(-.54,.847,-.037,.275,.02,.391,paper,'Writing desk').rotation.y=-.14
 box(-.51,.843,.193,.023,.002,.117,mat('#973519'),'Writing desk')
 for(let i=0;i<3;i++)box(-.102,.834+.001*i,.052,.435,.001,.506,paper,'Writing desk').rotation.y=-.074*i
 box(-.12,.842,.05,.46,.02,.48,paper,'Writing desk').rotation.y=.08
 const front=journal.clone()
 front.scale.y=1;front.position.y=.86;scene.add(front)
 const hingeOffset=new V(.14,0,0).applyAxisAngle(new V(0,1,0),-.14)
 const left=front.position.clone().sub(hingeOffset)
 const note=map(c=>{
  c.fillStyle='#f4e6c9';c.fillRect(0,0,1024,1024)
  c.fillStyle='#342219';c.font='italic 96px cursive';c.fillText('Kavyarang',68,205)
  c.font='italic 53px Georgia';c.fillText('Lafzon Ke Legend',75,390);c.fillText('Literature Premier League',75,490);c.fillText('Gaurav Pawar',430,880)
 })
 const page=put(new T.PlaneGeometry(.42,.457),new T.MeshStandardMaterial({map:note}),-.12,.854,.05,'Writing desk')
 page.rotation.x=-Math.PI/2
 line([.205,.85,.2],[.29,.85,-.08],.009,dark,'Writing desk')
 line([.29,.85,-.08],[.3,.85,-.11],.009,gold,'Writing desk')
 shadow(-1.43,.027,-1,1.5,1.25)
 const lamp=mat('#095235',.2)
 cyl(.61,.853,-.22,.16,.055,gold,'Lamp')
 for(const [y,r] of [[.879,.133],[.892,.103],[.906,.073],[.918,.048],[1.201,.033],[1.218,.041]])cyl(.61,y,-.22,r,.017,gold,'Lamp',r+.01)
 line([.77,1.35,-.2],[.77,1.106,-.2],.002,gold,'Lamp')
 cyl(.77,1.1,-.2,.009,.024,gold,'Lamp')
 cyl(.61,1.07,-.22,.019,.44,gold,'Lamp')
 for(const x of [.39,.83])line([.61,1.24,-.22],[x,1.37,-.22],.012,gold,'Lamp')
 box(.61,1.405,-.22,.432,.159,.249,lamp,'Lamp',.075)
 const bulb=glow('#ffe5ad')
 box(.61,1.321,-.22,.36,.015,.171,bulb,'Lamp')
 shadow(.61,.823,-.22,.61,.54)
 shadow(-.07,.833,.082,.85,.84);shadow(.24,.834,.08,.065,.4)
 shadow(.66,.833,-.16,.72,.56);shadow(.68,.825,-.18,.67,.59)
 // Closed-back headphones, laid flat beside the blotter.
 const shell=mat('#26211d',.46),pad=mat('#120f0d',.9),hx=.85,hz=.17
 shadow(hx,.823,hz+.02,.36,.34)
 const arc=(r:number,w:number,m:T.Material,y:number)=>{const o=put(new T.TorusGeometry(r,w,12,56,Math.PI),m,hx,y,hz-.012,'Headphones');o.rotation.set(-Math.PI/2,0,.35);o.scale.set(1,1.18,2.1)}
 arc(.081,.0052,shell,.844);arc(.0755,.006,pad,.843)
 const dome=new T.LatheGeometry([[0,0],[.04,0],[.041,.006],[.038,.017],[.03,.025],[.018,.0285],[0,.029]].map(([r,h])=>new T.Vector2(r,h)),48)
 for(const s of [-1,1]){
  const ex=hx+s*.082*Math.cos(.35)+.004*s,ez=hz-.012-s*.082*Math.sin(.35)+.026
  const cup=put(dome,shell,ex,.8385,ez,'Headphones');cup.rotation.z=s*.07
  const ring=put(new T.TorusGeometry(.0245,.0011,8,48),gold,ex,.8655,ez,'Headphones');ring.rotation.set(Math.PI/2,s*.07,0)
  const cushion=put(new T.TorusGeometry(.0315,.0115,14,40),pad,ex,.834,ez,'Headphones');cushion.rotation.x=Math.PI/2
  line([ex-s*.006,.852,ez-.034],[ex-s*.012,.846,ez-.058],.0034,gold,'Headphones')
 }
 const light=new T.PointLight(0xffcb82,1.15,2.5)
 light.position.set(.61,1.25,-.18);scene.add(light)
 const daylight=new T.PointLight(0xffe4b8,4,7)
 daylight.position.set(-1,2,-1.4);scene.add(daylight)
 const list=books.length?books:[{id:'Books'}]
 list.forEach((b,i)=>{
  const x=.36+i*.077
  const spine=box(x,1.5805,-2.66,.064,.333,.21,paper,b.id)
  const cover=box(x+.032,1.5805,-2.66,.008,.333,.218,cloth,b.id)
  spines.push(spine);covers.push(cover)
 })
 return {start:new V(-.35,1.61,2.51),seat:new V(0,1.4,1.57),aim:new V(0,1.09,-.56),light,
 animate(t,key,k,camera){
  daylight.intensity=2.6+.11*Math.sin(t*.35)
  bulb.color.set('#ffe5ad').multiplyScalar(.08+light.intensity)
  lamp.emissive.setScalar(light.intensity*.035)
  const open=key==='Drawer'?k:0
  drawer.position.z=.23+.3*open;pull.position.z=.53+.3*open
  const angle=key==='Writing desk'?2.93*T.MathUtils.smootherstep(k,.12,1):0
  front.rotation.set(0,-.14,angle,'YXZ')
  front.position.copy(left).add(hingeOffset.clone().applyAxisAngle(new V(Math.sin(-.14),0,Math.cos(-.14)),angle))
  list.forEach((b,i)=>{
   const active=key===b.id?k:0,x=.36+i*.077
   const book=spines[i],cover=covers[i]
   book.position.z=-2.66+active*.73;book.rotation.y=-T.MathUtils.smootherstep(active,.32,.87)*Math.PI/2
   const axis=new V(0,1,0)
   const hinge=new V(.032,0,.106).applyAxisAngle(axis,book.rotation.y)
   cover.position.copy(book.position).add(hinge).add(new V(0,0,-.106).applyAxisAngle(axis,book.rotation.y-Math.max(0,active-.75)*5))
   cover.rotation.y=book.rotation.y-Math.max(0,active-.75)*5
   if(active){
    camera.position.lerp(new V(x,1.61,-1.16),active)
    camera.quaternion.slerp(new T.Quaternion(),active)
   }
  })
 }}
}
