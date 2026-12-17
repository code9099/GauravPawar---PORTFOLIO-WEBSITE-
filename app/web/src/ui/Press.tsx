import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {proof} from './proof'

export default function Press({live}:{live:boolean}){
  const [src,setSrc]=useState('')
  const [status,setStatus]=useState('')
  const index=useRef(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const busy=status==='Posing…'
  async function shoot(){
    if(busy) return
    dialog.current?.close()
    setStatus('Posing…')
    try {
      const image=await proof(index.current,live)
      if(!dialog.current) return
      setSrc(image)
      index.current=(index.current+1)%3
      dialog.current.showModal()
      dialog.current.querySelector('a')?.focus()
      setStatus('')
    }catch{ setStatus('Try again') }
  }
  return <>
    <button className="print" disabled={busy} onClick={shoot} aria-haspopup="dialog" aria-live="polite">
      <svg aria-hidden viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M3 10H9L12 6H20L23 10H29V26H3Z"/><circle cx="16" cy="17.5" r="5.4"/><path d="M24 13h2"/>
      </svg>{status||'Print portrait'}
    </button>
    {createPortal(<dialog className="proof" ref={dialog} aria-label="Portrait print"
      onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
      {src&&<img src={src} alt="Gaurav Pawar in a limited palette of screen-print inks"/>}
      <div><a download="gaurav-pawar.png" href={src}>Save PNG ↓</a>
      <button className="another" onClick={shoot}>{live?'Next pose':'Next ink'} ↻</button>
      <button onClick={()=>dialog.current?.close()}>Close ×</button></div>
    </dialog>,document.body)}
  </>
}
