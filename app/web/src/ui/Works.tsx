import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { projects, type Work } from '../data/works'
import { useStore } from '../store'

import { architecture } from '../data/architecture'

function Architecture({slug}:{slug:string}) {
  const {stack,steps,capture,caption}=architecture[slug]
  const [selected,select]=useState(0)
  return <section className="architecture" aria-label="Technical architecture">
    <h3>How it works</h3>
    <div className="flow" role="group" aria-label="Explore the workflow">
      {steps.map(([name],i)=><button key={name} type="button" aria-pressed={selected===i}
        aria-controls="step-detail" onClick={()=>select(i)}>{name}</button>)}
    </div>
    <p id="step-detail" aria-live="polite">{steps[selected][1]}</p>
    <h3>Technology stack</h3>
    <p>{stack}</p>
    {capture && <figure><img src={import.meta.env.BASE_URL+'works/'+capture} width="1440" height="900" loading="lazy" alt={caption}/><figcaption>{caption}</figcaption></figure>}
  </section>
}

const Markdown = lazy(() => import('react-markdown'))

function Detail({work,close,show}:{work: Work; close: () => void; show: (work:Work)=>void}) {
  const next=projects[(projects.indexOf(work)+1)%projects.length]
  const ref = useRef<HTMLDialogElement>(null)
  const {scrollYProgress:reading}=useScroll({container:ref})
  useEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      root.style.overflow = overflow
      if (previous instanceof HTMLElement) previous.focus({preventScroll:true})
    }
  },[])
  return <dialog ref={ref} aria-labelledby="work-title" onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}
    onKeyDown={e => {
      if (e.key !== 'Tab') return
      const items = e.currentTarget.querySelectorAll<HTMLElement>('button, a[href]')
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
        e.currentTarget.scrollTop = 0
      }
    }}>
    <article>
      <button className="close" onClick={close} aria-label="Close case study">
        <svg aria-hidden viewBox="0 0 48 48">
          <motion.circle cx="24" cy="24" r="22.5" fill="none" stroke="var(--accent)" strokeWidth="1.5"
            transform="rotate(-90 24 24)" style={{pathLength:reading}}/>
          <path d="M17 17L31 31M31 17L17 31" fill="none" stroke="currentColor" strokeWidth="1.6"/>
        </svg>
      </button>
      <img key={work.slug} src={work.cover} className="banner" alt="" />
      <div key={'copy-'+work.slug} className="copy">
        <div className="label">{work.tags.join('  /  ')}</div>
        <h2 id="work-title" aria-live="polite">{work.title}</h2>
        <p className="role">{work.role}</p>
        <Suspense fallback={<p>Loading case study…</p>}>
          <Markdown skipHtml allowedElements={['h2','p','strong','em','ul','li']} components={{h2:({children}) => <h3>{children}</h3>}}>
            {work.body}
          </Markdown>
        </Suspense>
        <Architecture slug={work.slug}/>
        <button className="next-case" onClick={()=>{
          const dialog=ref.current!
          dialog.scrollTop=0
          reading.set(0)
          dialog.querySelector<HTMLButtonElement>('.close')?.focus({preventScroll:true})
          show(next)
        }}>
          <span className="label">Next project</span>{next.title}<span aria-hidden>→</span>
        </button>
        <div className="links">
          {work.url && <a href={work.url} target="_blank" rel="noopener noreferrer">{work.slug==='zariya'?'Visit marketplace (sign-in)':'Visit website'} ↗</a>}
          <a href={work.repository} target="_blank" rel="noopener noreferrer">{work.privateRepo?'GitHub (private · collaborators only)':'GitHub'} ↗</a>
          <button className="return" onClick={close}>Back to gallery</button>
        </div>
      </div>
    </article>
  </dialog>
}

export default function Works() {
  const [active,setActive] = useState<Work | null>(null)
  const still = useStore(s => s.still)
  const gallery = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const {scrollYProgress} = useScroll({target:gallery,offset:['start start','end end']})
  const [range,setRange] = useState(0)
  const stops=useRef([0])
  const [current,setCurrent]=useState(0)
  const selected=useRef(0)
  function locate(offset:number) {
    const nearest=stops.current.reduce((n,x,i,list)=>Math.abs(x-offset)<Math.abs(list[n]-offset)?i:n,0)
    if(nearest!==selected.current) {
      selected.current=nearest
      setCurrent(nearest)
    }
  }
  useMotionValueEvent(scrollYProgress,'change',t=>locate(t*range))
  useEffect(() => {
    const el = track.current!
    const measure = () => {
      const max=still ? 0 : Math.max(0, el.scrollWidth - document.documentElement.clientWidth)
      const cards=el.querySelectorAll<HTMLElement>('.project')
      stops.current=[0,...Array.from(cards,(card,i)=>{
        const center=(document.documentElement.clientWidth-card.offsetWidth)/2
        return Math.min(max,card.offsetLeft-(i?center:0))
      })]
      locate(-gallery.current!.getBoundingClientRect().top)
      setRange(max)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize',measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize',measure)
    }
  },[still])
  const x = useTransform(scrollYProgress,[0,1],[0,-range])
  const fade = useTransform(scrollYProgress,[0,.11],[1,0])
  const accessible=useTransform(scrollYProgress,t=>t>.11?'none':'auto')
  // The index uses a full viewport of scroll. Each project then advances
  // one equal division of the navigation rail, regardless of card width.
  const fill=useTransform(scrollYProgress,t=>{
    const positions=stops.current
    const dst=t*range
    if(!range || !dst) return 0
    const j=positions.findIndex(p=>p>=dst)
    if(j<=0) return 1
    return (j-1+(dst-positions[j-1])/(positions[j]-positions[j-1]))/projects.length
  })

  const reveal = (el: HTMLButtonElement) => {
    if (still || !gallery.current || !track.current) return
    const rect = el.getBoundingClientRect()
    if (rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight) return
    const offset = el.offsetLeft - (document.documentElement.clientWidth - el.offsetWidth) / 2
    const top = gallery.current.getBoundingClientRect().top + scrollY + Math.min(offset,range)
    window.scrollTo({top,behavior:'instant'})
  }
  const goTo = (i:number) => {
    if (gallery.current) window.scrollBy({top:gallery.current.getBoundingClientRect().top + stops.current[i], behavior:'smooth'})
  }
  return <section id="works" aria-labelledby="works-title">
    <div className="wk-gallery" ref={gallery} style={still ? {} : {height:'calc(100dvh + '+range+'px)'}}>
      <div className="sticky">
        <motion.div className="index" style={still ? {opacity:1} : {opacity:fade,pointerEvents:accessible}}>
          <h2 id="works-title"><small>03 / 04</small>Selected <em>experiments</em></h2>
          {projects.map((project,i) => <button key={project.slug} aria-haspopup="dialog" onClick={() => setActive(project)}
            onFocus={e => {
              if (e.currentTarget.matches(':focus-visible') && !still) gallery.current?.scrollIntoView({behavior:'instant'})
            }}>
            <span className="label">0{i+1}</span><strong>{project.title}{!i && <small>Flagship · Founder &amp; Full-Stack AI Engineer</small>}</strong>
            <img src={project.cover} alt="" loading="lazy" />
            <span aria-hidden>↗</span>
          </button>)}
          <button onClick={()=>goTo(1)} className="advance">Browse gallery <span aria-hidden>→</span></button>
        </motion.div>
        <motion.div className="track" ref={track} style={still ? {x:0} : {x}}>
          {projects.map((project,i) => <button key={project.slug} className="project"
            aria-label={'Read case study for '+project.title} aria-haspopup="dialog"
            onClick={() => setActive(project)}
            onFocus={e => reveal(e.currentTarget)}>
            <span className="label">0{i+1} &nbsp; / &nbsp; {i===0?'Flagship · '+project.tags[0]:project.tags[0]}</span>
            <span className="project-title">{project.title}</span>
            <span className="project-question">{project.question}</span>
            <span className="art"><img src={project.cover} alt="" loading="lazy"/></span>
            <span className="read">Read case study <span aria-hidden>↗</span></span>
          </button>)}
        </motion.div>
        {!still && <div className="progress" role="group" aria-label="Gallery navigation" onKeyDown={e=>{
          const controls=Array.from(e.currentTarget.querySelectorAll('button'))
          const i=controls.indexOf(e.target as HTMLButtonElement)
          const keys:Record<string,number>={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:controls.length-1}
          if(i<0 || !(e.key in keys)) return
          e.preventDefault()
          const next=Math.max(0,Math.min(controls.length-1,keys[e.key]))
          controls[next].focus({preventScroll:true})
          goTo(next)
        }}>
          <div className="rail"><motion.div style={{scaleX:fill}}/></div>
          {['Project index',...projects.map(p=>p.title)].map((name,i)=>
            <button key={name} aria-label={'Show '+name} aria-current={current===i?'step':undefined}
              onClick={()=>goTo(i)}>{i?'0'+i:<svg aria-hidden viewBox="0 0 18 18" width="15" stroke="currentColor" strokeWidth="1.5"><path d="M2 4H16M2 9H16M2 14H16"/></svg>}</button>
          )}
        </div>}
      </div>
    </div>
    {active && <Detail work={active} show={setActive} close={() => setActive(null)}/>}
  </section>
}
