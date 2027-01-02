import { profile } from './profile'

export type V3 = [number, number, number]
type Entry = { label: string; heading: string; body: string; focus: V3; yaw: number; roll: number; height: number }

// The geometry and content share each stop. Heights are the visible vertical span
// at the focus plane. Follow the gaze, the embroidered signature and the opposite temple.
const entries: Entry[] = [
  { label: 'Education', heading: profile.school, body: profile.degree,
    focus: [.366, .02, .915], yaw: 21, roll: -5, height: 2.23 },
  { label: 'Current role', heading: profile.organization, body: 'AI internship · Admissions automation',
    focus: [.728, -2.144, .542], yaw: 22, roll: 2, height: 1.48 },
  { label: 'Focus', heading: 'Applied AI & software', body: profile.intro,
    focus: [-.41, .06, .82], yaw: -33, roll: 5, height: 3.22 },
]
export const FPS = 24
export const FRAMES_PER_NODE = 50
export const NODE_LINE = .30
export const timeline = entries.map((entry, i) => ({
  ...entry, id: 'focus-' + (i + 1), frame: (i + 1) * FRAMES_PER_NODE,
}))
export const resumeFrames = timeline.length * FRAMES_PER_NODE
export const worksEntry = resumeFrames + FRAMES_PER_NODE
export const lastFrame = worksEntry + FRAMES_PER_NODE

// Adapted from the MIT scene. Cache document-space positions on layout changes.
export function measureStops() {
  return [...document.querySelectorAll<HTMLElement>('[data-point]')].map(
    el => el.getBoundingClientRect().top + scrollY - innerHeight * NODE_LINE
  )
}
const saturate = (n: number) => Math.min(1, Math.max(0, n))
export function frameAt(y: number, stops: number[], gallery: number, end: number) {
  if (y >= gallery - innerHeight) {
    const entrance = Math.min(worksEntry, end)
    if (y < gallery) return resumeFrames + (entrance - resumeFrames) * saturate(1 + (y - gallery) / innerHeight)
    return entrance + (end - entrance) * saturate((y - gallery) / innerWidth)
  }
  for (let i = 0; i < stops.length; i++) {
    if (y > stops[i]) continue
    const prev = stops[i - 1] || 0
    const t = (y - prev) / Math.max(1, stops[i] - prev)
    // Let the thread travel from the glasses to the jacket.
    const dwell = i===1 ? .15 : i===0 ? .25 : .3
    const p = saturate((t - dwell) / (1 - 2 * dwell))
    return (i + p * p * (3 - 2 * p)) * FRAMES_PER_NODE
  }
  return resumeFrames
}
