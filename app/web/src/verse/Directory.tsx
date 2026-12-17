import {useRef,useState,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {places,room,site} from './routes'
import './directory.css'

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
    {open&&createPortal(<dialog onClose={()=>set(false)} ref={ref} className="directory" aria-label="Gauravverse rooms"
      onClick={e=>{if(e.currentTarget===e.target) ref.current?.close()}}>
      <div><button type="button" onClick={()=>ref.current?.close()} aria-label="Close rooms">×</button>
      <small>GP &nbsp; / &nbsp; VISITOR GUIDE</small><h2>The <em>Gauravverse</em></h2>
      {places.map(([key,title,line],i)=><a key={key} href={site(key?key+'/':'')} aria-current={key===room?'page':undefined}>
        <span>0{i+1}</span><strong>{title}</strong><i>{key===room?'You are here':line}</i><b aria-hidden>↗</b>
      </a>)}</div></dialog>,document.body)}
  </>
}
