import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { measureStops, timeline } from '../data/focusPoints'
import { useStore } from '../store'

export default function Resume() {
  const active = useStore(s => s.active)
  const still = useStore(s => s.still)
  useEffect(() => {
    let stops: number[] = []
    const pin=document.getElementById('focus-2')
    // On portrait screens the internship caption crosses the moving
    // thread. Reveal it once the camera reaches the embroidery.
    let previous=-1
    const paths=document.querySelectorAll<HTMLElement>('.timeline .trace')
    const fills:number[]=[]
    const update = () => {
      if(pin && stops.length>1) {
        const incoming=Math.min(1,Math.max(0,1-(stops[1]-scrollY)/(innerHeight*.175)))
        if(incoming!==previous) {
          pin.style.setProperty('--incoming',String(incoming))
          pin.toggleAttribute('data-waiting',incoming===0)
          previous=incoming
        }
      }
      paths.forEach((el,i)=>{
        const fraction=Math.max(0,Math.min(1,(scrollY-stops[i])/(stops[i+1]-stops[i])))
        if(fills[i]!==fraction) {
          el.style.transform='scaleY('+fraction+')'
          fills[i]=fraction
        }
      })
      const nearest = stops.reduce((a,b,i) => Math.abs(scrollY-b) < Math.abs(scrollY-stops[a]) ? i : a,0)
      if (useStore.getState().active !== nearest) useStore.getState().setActive(nearest)
    }
    const measure = () => { stops = measureStops(); update() }
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',measure)
    }
  },[])
  return <section className="resume" id="resume" aria-labelledby="resume-title">
    <h2 id="resume-title"><small>02 / 04</small>My <em>journey</em></h2>
    <ol className="timeline">
      {timeline.map((entry,i) => <li key={entry.id} data-point={entry.id} id={entry.id} data-stop={entry.frame}
        aria-current={active === i ? 'step' : undefined}>
        {i<timeline.length-1 && <span className="trace" aria-hidden/>}
        <div className="caption">
          <motion.div className="entry" initial={still ? false : {opacity:0,y:26}}
            whileInView={{opacity:1,y:0}} viewport={{margin:'0px 0px -4%'}}
            transition={{duration:still ? 0 : .56,ease:[.22,1,.36,1]}}>
            <a href={'#'+entry.id} className="label">0{i+1} &nbsp; / &nbsp; {entry.label}</a>
            <h3>{entry.heading}</h3>
            <p>{entry.body}</p>
          </motion.div>
        </div>
      </li>)}
    </ol>
  </section>
}
