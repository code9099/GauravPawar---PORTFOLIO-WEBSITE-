import {lazy,Suspense} from 'react'
import {room,site,places} from './routes'
import Directory from './Directory'
import {Mark} from '../ui/Orbit'
import {useStore} from '../store'
import './rooms.css'
const experiences={
  cafe:lazy(()=>import('./Cafe')),
  library:lazy(()=>import('./Library')),
  achievements:lazy(()=>import('./Wall')),
  work:lazy(()=>import('./Workshop'))
}
export default function Rooms(){
  const Room=experiences[room||'cafe']
  return <div className={'verse '+room+(useStore(s=>s.still)?' still':'')}>
    <div className="mapbar"><a href={site()} aria-label="Home"><Mark/></a>
    <span>{places.findIndex(p=>p[0]===room)+1} / 5</span>
    <Directory/></div>
    <Suspense fallback={<p className="opening">Turning the page…</p>}><Room/></Suspense>
  </div>
}
