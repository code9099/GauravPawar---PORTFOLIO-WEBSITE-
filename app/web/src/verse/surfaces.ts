import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {site} from './routes'

export function surfaces(scene:T.Scene){
 const loader=new T.TextureLoader()
 let revision=0,dead=false
 function pbr(name:string,color:string,u=1,v=1){
  function tex(kind:string){
   const map=loader.load(site('interiors/'+name+'-'+kind+'.jpg'),()=>revision++)
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.repeat.set(u,v);map.anisotropy=4
   if(kind==='Diffuse')map.colorSpace=T.SRGBColorSpace
   return map
  }
  return new T.MeshStandardMaterial({color,map:tex('Diffuse'),normalMap:tex('nor_gl'),roughnessMap:tex('Rough'),normalScale:new T.Vector2(.68,.68),roughness:.88})
 }
 const wood=pbr('wood_table_001','#c29879'),floor=pbr('wood_floor_deck','#916953',3,3)
 const plaster=pbr('painted_plaster_wall','#456458',3,1.5)
 const hide=pbr('brown_leather','#bd8265')
 const brass=new T.MeshStandardMaterial({color:'#c99a53',roughness:.3,metalness:.78})
 function chairs(library:boolean){
  new GLTFLoader().load(site('interiors/club.glb'),({scene:model})=>{
   if(dead){model.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});return}
   model.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.name=''
    const m=({Hide:hide,Walnut:wood,Brass:brass} as Record<string,T.Material>)[o.material.name]
    if(m){o.material.dispose();o.material=m}
    o.castShadow=o.receiveShadow=true
   })
   const places=[[-2.8,2.65,2.36],[2.8,2.65,-2.36]]
   if(library)places.push([-1.44,-1.17,.54])
   for(const [x,z,a] of places){
    const chair=model.clone()
    chair.rotation.y=a;chair.position.set(x,.026,z);scene.add(chair)
   }
   revision++
  })
 }
 return {wood,floor,plaster,hide,chairs,get revision(){return revision},dispose(){dead=true}}
}
