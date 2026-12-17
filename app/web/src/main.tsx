import { createRoot } from 'react-dom/client'
import {lazy,Suspense} from 'react'
import {room,places} from './verse/routes'
import './styles.css'
import './press.css'
import './exhibition.css'

// eslint-disable-next-line react-refresh/only-export-components -- entry point mounts one route
const App=room?lazy(()=>import('./verse/Rooms')):lazy(()=>import('./App'))
if(room)document.title=places.find(p=>p[0]===room)![1]+' — Gaurav Pawar'
createRoot(document.getElementById('root')!).render(<Suspense fallback={null}><App/></Suspense>)
