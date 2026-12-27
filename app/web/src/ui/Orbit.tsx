import {useRef} from 'react'
import { signature } from '../signature'

export function Mark() {
  return <svg aria-hidden viewBox="0 0 80 56" fill="none" stroke="currentColor" strokeWidth="3.6"
    strokeLinecap="round" strokeLinejoin="round"><path d={signature}/></svg>
}

export function Pencil() {
  return <svg className="pencil" aria-hidden viewBox="0 0 80 60" fill="currentColor">
    <path d="M10 52Q9 44 0 13Q-1 8 3 9Q6 10 7 19L12 47Z M26 42Q33 21 44 4Q46 0 49 3L29 43Z M42 50Q61 38 75 34Q79 33 77 37Q60 42 44 53Z"/>
  </svg>
}

// The small title is traced in one pen weight, independent of installed fonts.
export function Title() {
  return <svg className="hand" viewBox="0 0 323 55" role="img" aria-label="The Curious Mind" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.8">
    <path pathLength={1} d="M3 14Q19 8 42 7 M24 11Q18 28 17 43 M44 3L33 40C37 33 49 17 48 25S42 45 53 36 M55 33C68 30 66 17 60 23S47 52 74 32"/>
    <path pathLength={1} d="M114 15C128 -4 96 7 90 29S110 40 116 31 M122 23C114 46 121 44 133 22C127 44 132 40 137 35 M143 21L138 39Q149 16 154 23 M162 22C159 33 154 45 167 34 M164 13l1 -2 M179 22C170 18 162 40 171 40S189 17 177 23Q181 30 191 25 M193 21C185 46 193 43 204 21C196 48 208 36 215 27 M228 22C225 16 210 25 216 29S225 38 211 40"/>
    <path pathLength={1} d="M240 40Q245 25 252 9L254 34L275 6Q265 23 264 40 M282 22Q272 45 285 36 M284 13l1 -2 M292 21L287 39Q307 10 302 28T308 36 M315 26C308 17 300 43 308 39Q318 31 322 5Q309 42 318 40" transform="translate(-5)"/>
    <path pathLength={1} d="M95 49Q142 44 221 45L170 49" strokeWidth="1.9"/>
  </svg>
}

// Keep the decorative sticker when there is no animated portrait.
export function Sticker({staticMode}:{staticMode:boolean}) {
  const ref=useRef<HTMLButtonElement>(null)
  return <button type="button" className="sticker" ref={ref} aria-label="Make Gaurav wink" disabled={staticMode}
    onClick={()=>{
      window.dispatchEvent(new Event('portrait-wink'))
      const el=ref.current
      if(!el) return
      el.classList.remove('wink')
      void el.offsetWidth
      el.classList.add('wink')
    }} onAnimationEnd={()=>ref.current?.classList.remove('wink')}>
    <svg aria-hidden viewBox="-55 -55 110 110">
      <path fill="var(--butter)" d={Array.from({length:36},(_,i)=>{
        const a=i*Math.PI/18, r=(i%2 ? 42:51)+Math.sin(i*7)*1.4
        return (i?'L':'M')+(r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2)
      }).join('')+'Z'}/>
      <g fill="var(--ink)" transform="rotate(12)">
        <ellipse cx="-13" rx="10.8" ry="19"/><ellipse className="wink-eye" cx="13" rx="10.8" ry="19"/>
        <g fill="#fffdf2"><ellipse cx="-17" cy="-6" rx="4.3" ry="6"/><ellipse className="wink-eye" cx="9" cy="-6" rx="4.3" ry="6"/></g>
      </g>
    </svg>
  </button>
}
