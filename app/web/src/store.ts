import { create } from 'zustand'

interface State {
  still: boolean
  active: number
  setActive: (i: number) => void
  setStill: (v: boolean) => void
}
export const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
function initial(){
  try {return motionQuery.matches || localStorage.getItem('gp-motion')==='off'}
  catch {return motionQuery.matches}
}
export const useStore = create<State>(set => ({
  still: initial(),
  active: -1,
  setActive: active => set({ active }),
  setStill: still => {
    try { localStorage.setItem('gp-motion',still?'off':'on') } catch { /* private browser */ }
    set({ still })
  },
}))
motionQuery.addEventListener('change', () => useStore.setState({still:initial()}))
