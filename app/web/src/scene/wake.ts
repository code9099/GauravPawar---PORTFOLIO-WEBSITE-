import { isStill } from '../store'

/** True during the blink. Optional work waits so it stays smooth. */
export const opening = () => document.documentElement.dataset.opening !== undefined

const inputs = ['pointerdown','keydown','wheel','touchstart'] as const

/**
 * The signature opening. The still portrait shows at once; when the live one is
 * ready to take over, two paper lids close and open and it blinks awake.
 * Once per browser session, under a second, and any input ends it. Text is never
 * covered and nothing waits for it.
 */
export function wake() {
  if (isStill() || location.hash || scrollY > innerHeight*.2) return
  try {
    if (sessionStorage.getItem('opened')) return
    sessionStorage.setItem('opened','1')
  } catch { return } // private window
  const html = document.documentElement
  const end = () => {
    delete html.dataset.opening
    clearTimeout(timer)
    for (const e of inputs) window.removeEventListener(e,end)
  }
  const timer = setTimeout(end,1000)
  html.dataset.opening = ''
  for (const e of inputs) window.addEventListener(e,end,{passive:true})
}
