import { signature } from '../signature'

export type Shoot={index:number,cancel:()=>void,expose:(canvas:HTMLCanvasElement)=>void}
const inks=[
  ['#141953','#233fc8','#ff562d','#ffcc39'],
  ['#182d2d','#006454','#ff6526','#ffcdb8'],
  ['#2d1754','#cd2541','#3750d9','#ffaa27']
]

// Copy the composited WebGL frame synchronously before its back buffer clears.
// Poster mode uses the same crop on an authored still, with no GPU requirement.
export async function proof(index:number,live:boolean){
  const page=document.createElement('canvas')
  page.width=1080
  page.height=1320
  const ctx=page.getContext('2d',{willReadFrequently:true})!
  const [dark,blue,red,yellow]=inks[index]
  const stock='#fff2d6'
  ctx.fillStyle=stock
  ctx.fillRect(0,0,1080,1320)
  const loaded=await new Promise<boolean>((resolve,reject)=>{
    if(!live || !document.querySelector('canvas[data-ready]')) return resolve(false)
    const timeout=setTimeout(()=>resolve(false),3000)
    const cancel=()=>{
      clearTimeout(timeout)
      reject(new DOMException('Left portrait','AbortError'))
    }
    const expose=(canvas:HTMLCanvasElement)=>{
      clearTimeout(timeout)
      const side=Math.min(canvas.width,canvas.height)
      ctx.drawImage(canvas,(canvas.width-side)/2,(canvas.height-side)/2,side,side,45,156,990,990)
      resolve(true)
    }
    window.dispatchEvent(new CustomEvent<Shoot>('portrait-print',{detail:{index,expose,cancel}}))
  })
  if(!loaded){
    const img=new Image()
    img.src=import.meta.env.BASE_URL+'portrait.jpg'
    await img.decode()
    const d=img.height
    ctx.drawImage(img,Math.min(img.width-d,img.width*.71-d*.5),0,d,d,45,156,990,990)
  }
  const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
  const palette=[dark,blue,red,yellow,stock].map(rgb)
  const frame=ctx.getImageData(45,156,990,990)
  const data=frame.data
  // Cross-screen the luminance and preserve the separate warm jacket plate.
  for(let i=0;i<data.length;i+=4){
    const x=i/4%990,y=Math.floor(i/3960)
    const r=data[i],g=data[i+1],b=data[i+2]
    const u=(x*3+y*2)%29-14,v=(y*3-x*2+2900)%29-14
    const screen=(u*u+v*v)/400
    const l=.3*r+.55*g+.15*b
    const tone=l+64*(screen-.34)
    const plate=b>r+50?1:tone<76?0:tone<107?1:tone<171?2:tone<221?3:4
    const ink=palette[plate]
    const grain=((x*367+y*953+x*y)%67)*.24-7
    for(let j=0;j<3;j++)data[i+j]=ink[j]+grain
  }
  ctx.putImageData(frame,45,156)
  ctx.fillStyle=dark
  ctx.font='900 91px "DM Sans Variable", sans-serif'
  ctx.letterSpacing='-5px'
  ctx.fillText('The Curious Mind',40,111,830)
  ctx.save()
  ctx.translate(898,32);ctx.scale(1.62,1.62)
  ctx.strokeStyle=red;ctx.lineWidth=4;ctx.lineCap='round'
  ctx.stroke(new Path2D(signature));ctx.restore()
  ctx.letterSpacing='0px'
  ctx.font='italic 98px "Instrument Serif", serif'
  ctx.fillText('Gaurav Pawar',47,1264)
  ctx.font='bold 29px monospace'
  ctx.fillText('PORTRAIT   /   0'+(index+1),743,1246)
  for(let j=0;j<4;j++){
    ctx.fillStyle=inks[index][j];ctx.fillRect(745+j*73,1263,72,13)
  }
  return page.toDataURL('image/png')
}
