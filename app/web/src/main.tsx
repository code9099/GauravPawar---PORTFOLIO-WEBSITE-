import { createRoot } from 'react-dom/client'
import {room,places} from './verse/routes'
import './styles.css'
import './press.css'
import './exhibition.css'
import './store'

// Resolved before the first render. An empty Suspense fallback would make React hold
// the real page back for another 300 ms.
// Overlap the browser's first GPU process startup with the CPU portrait build.
// The visible canvas still verifies its own capabilities on the main thread.
if (!room && typeof OffscreenCanvas !== 'undefined' && typeof Worker !== 'undefined') {
  try {
    const probe = new Worker(new URL('./scene/gpu.worker.ts', import.meta.url))
    const timer = setTimeout(() => probe.terminate(), 4000)
    probe.onmessage = probe.onerror = () => {
      clearTimeout(timer)
      probe.terminate()
    }
  } catch { /* Workers are optional in restricted browsers. */ }
}
const page=room?import('./verse/Rooms'):import('./App')
if(room)document.title=places.find(p=>p[0]===room)![1]+' — Gaurav Pawar'
const root=document.getElementById('root')!
const offline=document.getElementById('offline')!
offline.hidden=true
page.then(({default:Page})=>{
  createRoot(root).render(<Page/>)
  offline.remove()
},()=>{
  // The code never arrived. Name, projects and email are still worth showing.
  offline.hidden=false
})
