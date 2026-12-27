import { useEffect, useRef } from 'react'
import { opening } from '../scene/wake'

function paper(host: HTMLElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return // Texture only. A browser that blocks canvas still gets the page.
  const pixels = ctx.createImageData(512,512)
  let seed = 3981
  for (let i=0; i<pixels.data.length; i+=4) {
    seed = (seed * 16807) % 2147483647
    pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = ((seed >>> 8) & 255)
    pixels.data[i+3] = 255
  }
  ctx.putImageData(pixels,0,0)
  host.style.backgroundImage = 'url(' + canvas.toDataURL() + ')'
}

// A single static paper layer avoids flicker over typography.
export default function Grain() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // A quarter of a million texels can wait until the scene has arrived.
    let timer = 0
    const settle = (tries: number) => {
      const busy = opening() || document.querySelector('.scene-bg canvas:not([data-ready])')
      if (busy && tries) timer = window.setTimeout(settle,400,tries-1)
      else if (ref.current) paper(ref.current)
    }
    timer = window.setTimeout(settle,1200,12)
    return () => clearTimeout(timer)
  },[])
  return <div className="grain" ref={ref} aria-hidden/>
}
