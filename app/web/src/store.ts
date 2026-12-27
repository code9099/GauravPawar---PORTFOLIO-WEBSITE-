import { create } from 'zustand'

// One preference record for every page. Motion, graphics, room sound and music
// are independent: changing one never touches another.
export type Motion = 'system' | 'full' | 'reduced'
export type Graphics = -1 | 0 | 1 | 2 | 3
interface Preferences {
  motion: Motion
  graphics: Graphics
  sound: boolean
  player: 'ask' | 'ready'
}
interface State extends Preferences {
  still: boolean
  active: number
  setActive: (i: number) => void
  set: (next: Partial<Preferences>) => void
}
const key = 'curious-prefs'
export const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
const defaults: Preferences = { motion: 'system', graphics: -1, sound: false, player: 'ask' }

function read(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Preferences> | null
    if (saved) return {
      motion: saved.motion === 'full' || saved.motion === 'reduced' ? saved.motion : 'system',
      graphics: [0, 1, 2, 3].includes(saved.graphics as number) ? saved.graphics as Graphics : -1,
      sound: saved.sound === true,
      player: saved.player === 'ready' ? 'ready' : 'ask',
    }
    // Carry over the two separate keys used before Experience Settings existed.
    return {
      ...defaults,
      motion: localStorage.getItem('gp-motion') === 'off' ? 'reduced' : 'system',
      sound: localStorage.getItem('room-sound') === 'yes',
    }
  } catch { return defaults }
}
const reduced = (motion: Motion) => motion === 'reduced' || (motion === 'system' && motionQuery.matches)
// Stylesheets follow this attribute, so an explicit choice also wins over the OS query.
const publish = (still: boolean) => { document.documentElement.dataset.motion = still ? 'reduced' : 'full' }

const first = read()
publish(reduced(first.motion))
export const useStore = create<State>((set, get) => ({
  ...first,
  still: reduced(first.motion),
  active: -1,
  setActive: active => set({ active }),
  set: next => {
    set(next)
    const { motion, graphics, sound, player } = get()
    const still = reduced(motion)
    set({ still })
    publish(still)
    try { localStorage.setItem(key, JSON.stringify({ motion, graphics, sound, player })) } catch { /* private window */ }
  },
}))
export const isStill = () => useStore.getState().still

function refresh(next: Partial<Preferences> = {}) {
  const still = reduced(next.motion ?? useStore.getState().motion)
  useStore.setState({ ...next, still })
  publish(still)
}
motionQuery.addEventListener('change', () => refresh())
window.addEventListener('storage', e => { if (e.key === key) refresh(read()) })
// A page restored by the Back button may be older than the visitor's last choice.
window.addEventListener('pageshow', e => { if (e.persisted) refresh(read()) })
