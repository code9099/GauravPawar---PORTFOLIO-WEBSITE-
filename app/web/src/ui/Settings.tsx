import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore, type Graphics, type Motion } from '../store'
import './settings.css'

function Choice<T extends string | number>({ name, title, note, value, options, pick }: {
  name: string; title: string; note?: string; value: T
  options: [T, string][]; pick: (v: T) => void
}) {
  return <fieldset>
    <legend>{title}</legend>
    <div>{options.map(([v, label]) => <label key={v}>
      <input type="radio" name={name} checked={value === v} onChange={() => pick(v)}/><span>{label}</span>
    </label>)}</div>
    {note && <p>{note}</p>}
  </fieldset>
}

export default function Settings() {
  const { motion, graphics, sound, player, still, set } = useStore()
  const [open, show] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (open) dialog.current?.showModal() }, [open])
  return <>
    <button type="button" className="settings-button" aria-haspopup="dialog" aria-label="Experience settings" title="Experience settings" onClick={() => show(true)}>
      <svg aria-hidden viewBox="0 0 24 24" width="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>
      </svg>
    </button>
    {open && createPortal(<dialog ref={dialog} className="settings" aria-labelledby="settings-title" onClose={() => show(false)}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <div>
        <button type="button" className="settings-close" aria-label="Close settings" onClick={() => dialog.current?.close()}>×</button>
        <h2 id="settings-title">Your <em>visit</em></h2>
        <Choice<Motion> name="motion" title="Animation" value={motion} pick={v => set({ motion: v })}
          options={[['system', 'Match my device'], ['full', 'Full'], ['reduced', 'Reduced']]}
          note={motion === 'system' ? 'Your device currently asks for ' + (still ? 'reduced motion.' : 'full motion.') :
            still ? 'The portrait and rooms hold still. Everything stays readable.' : 'Always animated, whatever your device prefers.'}/>
        <Choice<Graphics> name="graphics" title="Graphics" value={graphics} pick={v => set({ graphics: v })}
          options={[[-1, 'Automatic'], [0, 'Light'], [1, 'Balanced'], [2, 'High'], [3, 'Ultra']]}
          note={graphics < 0 ? 'Adjusts to keep things smooth.' : 'Stays fixed until you change it.'}/>
        <Choice<string> name="sound" title="Room sound" value={sound ? 'on' : 'off'} pick={v => set({ sound: v === 'on' })}
          options={[['off', 'Off'], ['on', 'On']]} note="Rain in the café, birdsong in the reading room and small object sounds."/>
        <Choice<'ask' | 'ready'> name="player" title="Music player" value={player} pick={v => set({ player: v })}
          options={[['ask', 'Load when I ask'], ['ready', 'Load with On Repeat']]}
          note="Playback comes from Spotify. Songs never start on their own."/>
        <small>Saved in this browser only.</small>
      </div>
    </dialog>, document.body)}
  </>
}
