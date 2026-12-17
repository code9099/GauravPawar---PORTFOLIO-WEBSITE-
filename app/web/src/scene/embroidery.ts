import * as T from 'three'
import {signature} from '../signature'
import {finish,part} from './sculpt'

// Satin stitches across a single handwritten mark. Small changes of width,
// shadow and thread colour survive the macro shot without a mesh per stitch.
export function monogram(parent:T.Object3D,width:number,stitched=true) {
  const c=document.createElement('canvas')
  c.width=640
  c.height=448
  const ctx=c.getContext('2d')!
  ctx.scale(8,8)
  ctx.lineWidth=stitched?4.65:3.4
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.strokeStyle=stitched?'#24292b':'#eae5d8'
  ctx.stroke(new Path2D(signature))
  if(stitched) {
    ctx.globalCompositeOperation='source-atop'
    let seed=413
    const rand=()=>(seed=seed*16807%2147483647)/2147483647
    for(let i=0;i<190;i++) {
      ctx.strokeStyle='rgba(68,58,43,'+(.22+.41*rand())+')'
      ctx.lineWidth=.14+.19*rand()
      ctx.beginPath()
      ctx.moveTo(i*.68-32,0)
      ctx.lineTo(i*.68-11+rand(),56)
      ctx.stroke()
    }
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  const thread=finish('#ffffff',.94)
  thread.map=map
  thread.alphaTest=.28
  const mesh=part(parent,new T.PlaneGeometry(width,width*.7),thread)
  mesh.castShadow=false
  return mesh
}
