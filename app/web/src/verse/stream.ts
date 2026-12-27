import * as T from 'three'
import {site} from './routes'
import photos from '../knowledge/photos.json'

export const tiers=['Low','Balanced','High','Ultra']
export function quality(renderer:T.WebGLRenderer){
 const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory??6
 const cores=navigator.hardwareConcurrency||4
 let tier=memory<=3||cores<=2?0:memory>=8&&cores>=8?2:1
 let automatic=true,count=0,time=0,last=0,cooldown=0
 const max=renderer.capabilities.getMaxAnisotropy()
 return {
  get tier(){return tier},
  get filtering(){return Math.min(max,2**(tier+1))},
  get scale(){
   return Math.min(devicePixelRatio*[.78,1,1,1.25][tier],[1,1.35,1.8,2.25][tier],
    Math.sqrt([.85,1.8,3.8,8.4][tier]*1e6/(innerWidth*innerHeight)))
  },
  set(n:number){automatic=n===-1;if(!automatic)tier=n;count=time=0},
  sample(now:number){
   const ms=now-last;last=now
   if(now<cooldown||!automatic||ms>180||ms<3)return false
   time+=ms;count++
   if(count<90)return false
   const average=time/count
   count=time=0
   if(average>31&&tier>0)tier--
   else if(average<18&&tier<3)tier++
   else return false
   cooldown=now+8000
   return true
  }
 }
}

export function stream(meshes:T.Mesh[],refresh:()=>void){
 const loader=new T.TextureLoader()
 const items=meshes.map(mesh=>{
  const material=mesh.material as T.MeshBasicMaterial
  return {mesh,material,preview:material.map!,large:null as T.Texture|null,wanted:false,busy:false,error:false}
 })
 let dead=false
 return {
  update(camera:T.Camera,tier:number,filter:number,selected:number){
   const nearby=items.map(({mesh},i)=>({i,d:i===selected?0:mesh.position.distanceTo(camera.position)}))
    .filter(({d})=>d<4.7).sort((a,b)=>a.d-b.d).slice(0,[1,2,3,5][tier])
   items.forEach((item,i)=>{
    item.wanted=nearby.some(p=>p.i===i)
    if(!item.wanted){
     if(item.large){item.material.map=item.preview;item.large.dispose();item.large=null}
     return
    }
    if(item.busy||item.large||item.error)return
    item.busy=true
    const id=item.mesh.userData.photo
    loader.load(site(id==='15'?'gallery/15.png':photos[Number(id)-1].full),map=>{
     item.busy=false
     if(dead||!item.wanted){map.dispose();return}
     map.colorSpace=T.SRGBColorSpace;map.anisotropy=filter
     item.large=item.material.map=map
     refresh()
    },undefined,()=>{item.error=true;item.busy=false})
   })
  },
  dispose(){dead=true;items.forEach(i=>{i.preview.dispose();i.large?.dispose()})}
 }
}
