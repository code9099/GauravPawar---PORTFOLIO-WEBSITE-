import { create } from 'zustand'

interface State {
  still: boolean
  active: number
  setActive: (i: number) => void
  setStill: (v: boolean) => void
}
export const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
export const useStore = create<State>(set => ({
  still: motionQuery.matches,
  active: -1,
  setActive: active => set({ active }),
  setStill: still => set({ still }),
}))
motionQuery.addEventListener('change', e => useStore.getState().setStill(e.matches))
