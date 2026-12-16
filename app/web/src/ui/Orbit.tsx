import { useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { useStore } from '../store'

export function Star() {
  return <svg className="star" viewBox="-16 -16 32 32" fill="currentColor" aria-hidden>
    <path d="M0-16C1.7-3.2 3-1.8 14 0 3 1.8 1.7 3.2 0 16-1.7 3.2-3 1.8-14 0-3-1.8-1.7-3.2 0-16Z"/>
  </svg>
}

// The track behind the head fades at the rim of the sun. The near arc
// passes in front of the shoulders. Keep the hair free of fine linework.
export default function Orbit({progress}:{progress:MotionValue<number>}) {
  const still=useStore(s=>s.still)
  const x=useMotionValue(0), y=useMotionValue(0)
  const dx=useSpring(x,{stiffness:44,damping:14}), dy=useSpring(y,{stiffness:44,damping:14})
  const turn=useTransform(progress,[0,.52],[0,-18])
  const fade=useTransform(progress,[.04,.45],[1,0])
  useEffect(()=>{
    if(still) return
    const move=(event:PointerEvent)=>{
      if(event.pointerType!=='mouse'||scrollY>innerHeight) return
      x.set(16*(event.clientX/innerWidth-.5))
      y.set(16*(event.clientY/innerHeight-.5))
    }
    const reset=()=>{ x.set(0); y.set(0) }
    window.addEventListener('pointermove',move)
    document.documentElement.addEventListener('pointerleave',reset)
    return ()=>{
      window.removeEventListener('pointermove',move)
      document.documentElement.removeEventListener('pointerleave',reset)
    }
  },[still,x,y])
  return <div className="orbit" aria-hidden>
    <motion.svg viewBox="-600 -600 1200 1200" fill="none" style={still?{}:{x:dx,y:dy,rotate:turn,opacity:fade}}>
      <defs>
        <linearGradient id="signal" gradientTransform="rotate(90,.5,.5)">
          <stop stopColor="#ffcf98" stopOpacity="0"/>
          <stop offset=".15" stopColor="#ffcf98" stopOpacity=".15"/>
          <stop offset=".39" stopColor="#ffcf98" stopOpacity=".78"/>
          <stop offset=".72" stopColor="#ffcf98" stopOpacity=".21"/>
          <stop offset="1" stopColor="#ffe5bd" stopOpacity=".7"/>
        </linearGradient>
        <radialGradient id="flare">
          <stop stopColor="#fff3d4"/><stop offset=".14" stopColor="#ffcb7c" stopOpacity=".7"/>
          <stop offset="1" stopColor="#ff763b" stopOpacity="0"/>
        </radialGradient>
        <path id="nova" d="M0-21C1-4 2-2 16 0 2 2 1 4 0 21-1 4-2 2-16 0-2-2-1-4 0-21Z"/>
      </defs>
      <g stroke="#ffd4a3" strokeWidth=".85" opacity=".46">
        <path d="M-279-246A372 372 0 1 0 279-246"/>
        <path d="M-310-236A390 390 0 0 0-220 322M326 214A390 390 0 0 0 310-236" strokeWidth="2" strokeDasharray="1 8"/>
      </g>
      <g transform="rotate(-22)">
        <path d="M-385-218 A540 311 0 1 0 458-165" stroke="url(#signal)" strokeWidth="1.15"/>
        <circle cx="-540" r="11" stroke="#ffdaaa" strokeWidth=".95"/>
        <circle cx="-540" r="4" fill="#ffe9ca"/>
        <circle cx="220" cy="284" r="4" fill="#ffe0ab"/>
      </g>
      <g stroke="#ffe2b2" opacity=".55" strokeWidth="1">
        {[-28,-16,-4,8,20,32,44].map(a=>
          <path key={a} d="M384 0H396" transform={'rotate('+a+')'}/>
        )}
      </g>
      <g className="satellite">
        <path d="M-322 186A372 372 0 0 1 -372 0" stroke="url(#signal)" strokeWidth="1.6" transform="scale(1 -1)"/>
        <circle cx="-372" r="31" fill="url(#flare)"/>
        <circle cx="-372" r="5" fill="#fff6dc"/>
      </g>
      <g fill="#ffe7bb">
        <use href="#nova" transform="translate(-327 -177) scale(1.15)"/>
        <use href="#nova" transform="translate(-447 70) scale(.48)"/>
        <use href="#nova" transform="translate(350 -126) scale(.71)"/>
        <use href="#nova" transform="translate(369 261) scale(.45)"/>
      </g>
    </motion.svg>
  </div>
}
