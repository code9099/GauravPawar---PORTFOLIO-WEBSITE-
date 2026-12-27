import {useRef,useState,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {places,room,site,records} from './routes'
import './directory.css'

const link=(key:string)=>key==='on-repeat'?records:site(key&&key+'/')
export default function Directory(){
  const ref=useRef<HTMLDialogElement>(null)
  const [open,set]=useState(false)
  useEffect(()=>{if(open)ref.current?.showModal()},[open])
  return <>
    <button type="button" className="doorbell" aria-haspopup="dialog" onClick={()=>set(true)}>
      <svg aria-hidden viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M2 21H22M5 21V9a7 7 0 0114 0V21M8 21V9a4 4 0 018 0V21M12 17L15 21M12 17L9 21"/><circle cx="13" cy="12" r=".55"/>
      </svg>Rooms
    </button>
    {open&&createPortal(<dialog onClose={()=>set(false)} ref={ref} className="directory" aria-label="Rooms"
      onClick={e=>{if(e.currentTarget===e.target) ref.current?.close()}}>
      <div><button type="button" onClick={()=>ref.current?.close()} aria-label="Close rooms">×</button>
      <h2>Where <em>to?</em></h2>
      <nav aria-label="Rooms">{places.slice(0,-1).map(([key,title,theme])=><a key={key} href={link(key)} aria-current={key===room?'page':undefined}
        onClick={()=>ref.current?.close()}><strong>{title}</strong><i>{key===room?'You are here':theme}</i></a>)}</nav>
      <a className="express" href={site('review/')} aria-current={room==='review'?'page':undefined}>In a hurry? <span>Read the 30-second review</span></a>
      </div></dialog>,document.body)}
  </>
}
