import * as T from 'three'
import type { V3 } from '../data/focusPoints'
import { finish, part, line } from './sculpt'

type Panel = (side:number,u:number,v:number,lift?:number)=>V3

// Two-over, two-under twill. Keep the repeat small and let the mip chain
// average the threads back to a uniform tone in the wide shots.
export function twill() {
  const size=128, data=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const warp=((x>>2)+(y>>2))%4<2
    const rib=[-36,19,12,-11][(warp?x:y)%4]
    const fiber=Math.sin(12.3*x+y*72.1)*10
    const value=216+rib+fiber+(warp?10:-10)
    const i=4*(y*size+x)
    data[i]=data[i+1]=data[i+2]=value
    data[i+3]=255
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function tailor(root:T.Group,panel:Panel) {
  const thread=finish('#856b3c',.86)
  const metal=finish('#544e44',.57,.48)
  const tape=finish('#312d26',.8)
  // One batch for topstitching and one for teeth. Step by arc length
  // so stitch pitch stays constant over the shoulder and lapel curves.
  const stitches:T.Matrix4[]=[], teeth:T.Matrix4[]=[]
  const dummy=new T.Object3D()
  function run(path:(t:number)=>V3, zip=false) {
    const curve=new T.CatmullRomCurve3(Array.from({length:41},(_,i)=>new T.Vector3(...path(i/40))))
    const count=Math.ceil(curve.getLength()/(zip?.032:.041))
    for(let i=0;i<count;i++) {
      const u=(i+.5)/count
      curve.getPointAt(u,dummy.position)
      dummy.lookAt(curve.getPointAt(u+.35/count))
      dummy.scale.set(...(zip?[.027,.017,.016]:[.0045,.005,.023]) as V3)
      dummy.updateMatrix()
      const batch=zip?teeth:stitches
      batch.push(dummy.matrix.clone())
    }
  }
  for(const s of [-1,1]) {
    run(t=>panel(s,t*.66,.895,.01))
    run(t=>panel(s,.015,.28+.63*t,.009))
    run(t=>panel(s,.62*t,.61,.009))
    run(t=>panel(s,.297-.035*t,.18+t*.236,.009))
    run(t=>panel(s,0,.09+.85*t,.026),true)
  }
  for(const batch of [stitches,teeth]) {
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),batch===teeth?metal:thread,batch.length)
    batch.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    mesh.receiveShadow=true
    root.add(mesh)
  }
  const mount=new T.Group()
  mount.position.set(...panel(1,0,.317,.048))
  mount.rotation.z=.12
  root.add(mount)
  part(mount,new T.BoxGeometry(.075,.09,.04),metal)
  part(mount,new T.BoxGeometry(.051,.061,.044),tape)
  line(mount,metal,[[0,.034,.016],[0,.028,.06],[0,-.014,.064],[0,-.027,.017]],.009)
  line(mount,metal,[[-.021,.009,.047],[.021,.009,.047],[.023,-.1,.066],
    [.019,-.136,.074],[-.019,-.136,.074],[-.023,-.1,.066]],.008,0,true)
}
