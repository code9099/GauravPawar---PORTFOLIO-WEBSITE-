import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { artists } from '../knowledge/music'
import { toggle, usePlayer } from './player'

const OnRepeat = lazy(() => import('./OnRepeat'))
const key = '#on-repeat'
const inMusic = () => location.hash === key

// Opens over any page that links to #on-repeat, so Back and shared links work.
// The dialog stays mounted after closing: a song can carry on while the visitor looks around.
export default function MusicLayer() {
  const [open, show] = useState(inMusic)
  const [used, keep] = useState(open)
  const inside = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { status, artist } = usePlayer()
  useEffect(() => {
    const sync = () => {
      const next = inMusic()
      if (next) { inside.current = true; keep(true) }
      show(next)
    }
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync) }
  }, [])
  useEffect(() => {
    const el = dialog.current
    if (open && el && !el.open) el.showModal()
    if (!open && el?.open) el.close()
  }, [open, used])
  const close = () => {
    if (inside.current) history.back()
    else { history.replaceState(null, '', location.pathname + location.search); show(false) }
    inside.current = false
  }
  if (!used) return null
  const playing = status === 'playing'
  return <>
    <dialog ref={dialog} className="music-layer" aria-labelledby="onrepeat-title"
      onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
      <button type="button" className="music-close" onClick={close}>Close <span aria-hidden>×</span></button>
      <Suspense fallback={<p className="music-wait">Pulling out the records…</p>}><OnRepeat/></Suspense>
    </dialog>
    {!open && (playing || status === 'paused') && <aside className="now" aria-label="Music">
      <span className="disc" aria-hidden data-spin={playing}/>
      <a href={key}>{artists.find(a => a.id === artist)?.name ?? artists[0].name}<small>{playing ? 'Playing from Spotify' : 'Paused'}</small></a>
      <button type="button" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
    </aside>}
  </>
}
