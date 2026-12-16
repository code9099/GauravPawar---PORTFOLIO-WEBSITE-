import { motion, useTransform, type MotionValue } from 'framer-motion'
import { useStore } from '../store'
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

// Wax-pencil strokes in the margin of a portrait proof.
export default function Proof({progress}:{progress:MotionValue<number>}) {
  const still=useStore(s=>s.still)
  const opacity=useTransform(progress,[0,.28],[1,0])
  const y=useTransform(progress,[0,.5],[0,-40])
  return <motion.div className="proof" aria-hidden style={still?{}:{opacity,y}}>
    <Pencil/>
  </motion.div>
}

export function Swipe() {
  return <svg aria-hidden className="swipe" viewBox="0 0 360 28" fill="currentColor">
    <path d="M2 23 C30 15 125 8 179 7 C221 5 301 1 352 6 L355 9 Q341 7 320 9 L355 11
      C253 6 103 18 7 26 L13 24Z"/>
    <path d="M24 25 Q178 9 322 11 C278 12 172 14 94 20Z M66 13 Q144 5 292 4L177 8Z"/>
  </svg>
}
