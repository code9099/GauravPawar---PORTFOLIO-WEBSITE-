import { useEffect, useRef } from 'react'

// Repeating luminance grain avoids a second full-screen WebGL renderer.
export default function Grain() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 180
    const ctx = canvas.getContext('2d')!
    const pixels = ctx.createImageData(180,180)
    let seed = 3981
    for (let i=0; i<pixels.data.length; i+=4) {
      seed = (seed * 16807) % 2147483647
      pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = seed % 256
      pixels.data[i+3] = 255
    }
    ctx.putImageData(pixels,0,0)
    ref.current!.style.backgroundImage = 'url(' + canvas.toDataURL() + ')'
  },[])
  return <div className="grain" ref={ref} aria-hidden/>
}
