import {site} from '../verse/routes'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { projects, type Work } from '../data/works'
import { useStore } from '../store'

import { architecture } from '../data/architecture'

// A printed cutaway that visitors can change without sending a message.
const routes=[
  ['Stock check','Product variant','SQL catalogue lookup','Use the shop’s structured product data for the requested variant.'],
  ['Return policy','Policy question','Knowledge retrieval','Retrieve the relevant passages from this business’s documents.'],
  ['Unclear request','Low confidence','Human handoff','Route the conversation to a person when the model is uncertain.']
]

function Switchboard(){
  const [route,setRoute]=useState(0)
  const [,intent,action,explain]=routes[route]
  return <div className="switchboard">
    <b>Which path should a message take?</b>
    <div role="group" aria-label="Example customer intents">
      {routes.map(([title],i)=><button key={title} aria-pressed={route===i} onClick={()=>setRoute(i)}>{title}</button>)}
    </div>
    <div key={route} aria-live="polite" className="route">
      <span>{intent}</span><svg aria-hidden viewBox="0 0 100 40"><path d="M2 20 C37 -18 64 57 97 20M82 23L97 20L93 35"/></svg>
      <strong>{action}</strong>
      <p>{explain}</p>
    </div>
  </div>
}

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
    {slug==='anytimellm'&&<Switchboard/>}
    <h3>Technology stack</h3>
    <p>{stack}</p>
    {capture && <figure><img src={site('works/'+capture)} width="1440" height="900" loading="lazy" alt={caption}/><figcaption>{caption}</figcaption></figure>}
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
    <article data-product={work.slug}>
      <button className="close" onClick={close} aria-label="Close case study">
        <svg aria-hidden viewBox="0 0 48 48">
          <motion.circle cx="24" cy="24" r="22.5" fill="none" stroke="var(--accent)" strokeWidth="1.5"
            transform="rotate(-90 24 24)" style={{pathLength:reading}}/>
          <path d="M17 17L31 31M31 17L17 31" fill="none" stroke="currentColor" strokeWidth="1.6"/>
        </svg>
      </button>
      <div key={work.slug} className="folio"><span>The Curious Mind &nbsp; / &nbsp; 0{projects.indexOf(work)+1}</span>
        <img src={work.cover} className="banner" alt="" />
        <em>{work.question}</em></div>
      <div key={'copy-'+work.slug} className="copy">
        <div className="label">{work.tags.join('  /  ')}</div>
        <h2 id="work-title" aria-live="polite">{work.title}</h2>
        <p className="role">{work.role}</p>
        <Suspense fallback={<p>Loading case study…</p>}>
          <Markdown skipHtml allowedElements={['h2','p','strong','em','ul','li']} components={{h2:({children}) => <h3>{children}</h3>}}>
            {work.body}
          </Markdown>
        </Suspense>
        <Architecture key={work.slug} slug={work.slug}/>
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
  // push for entry, replace within a study and let browser Back close it.
  const open=(work:Work)=>{
    history.pushState({fromGallery:true},'', '#work/'+work.slug)
    setActive(work)
  }
  const change=(work:Work)=>{
    history.replaceState(history.state,'','#work/'+work.slug)
    setActive(work)
  }
  const close=()=>{
    if(history.state?.fromGallery) history.back()
    else {
      history.replaceState(null,'','#works')
      setActive(null)
      document.getElementById('works')?.scrollIntoView({behavior:'instant'})
    }
  }
  useEffect(()=>{
    const sync=()=>{
      const item=projects.find(p=>location.hash==='#work/'+p.slug)
      if(item && !history.state?.fromGallery)document.getElementById('works')?.scrollIntoView({behavior:'instant'})
      setActive(item??null)
    }
    sync()
    window.addEventListener('popstate',sync)
    window.addEventListener('hashchange',sync)
    return ()=>{
      window.removeEventListener('popstate',sync)
      window.removeEventListener('hashchange',sync)
    }
  },[])
  const still = useStore(s => s.still)
  const gallery = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const {scrollYProgress} = useScroll({target:gallery,offset:['start start','end end']})
  // A standalone gallery starts at y=0. Reserve scroll space before Motion measures its first frame.
  const [range,setRange] = useState(()=>location.pathname.includes('/work')?window.innerWidth*3:0)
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
    const preload=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){
        void import('react-markdown')
        preload.disconnect()
      }
    },{rootMargin:'100% 0px'})
    preload.observe(el)
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize',measure)
    return () => {
      preload.disconnect()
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
        <motion.div className="index" inert={!still&&current!==0} style={still ? {opacity:1} : {opacity:fade,pointerEvents:accessible}}>
          <h2 id="works-title"><small>{location.pathname.includes('/work')?'The Workshop':'03 / 04'}</small>Selected <em>work</em></h2>
          {projects.map((project,i) => <button key={project.slug} aria-haspopup="dialog"
            onPointerEnter={()=>window.dispatchEvent(new CustomEvent('project-gaze',{detail:i}))}
            onPointerLeave={()=>window.dispatchEvent(new CustomEvent('project-gaze',{detail:-1}))}
            onBlur={()=>window.dispatchEvent(new CustomEvent('project-gaze',{detail:-1}))} onClick={() => open(project)}
            onFocus={e => {
              window.dispatchEvent(new CustomEvent('project-gaze',{detail:i}))
              if (e.currentTarget.matches(':focus-visible') && !still) gallery.current?.scrollIntoView({behavior:'instant'})
            }}>
            <span className="label">0{i+1}</span><strong>{project.title}{<small>{['Founder · Revenue-generating WhatsApp AI','Voice-first marketplace · Nine Indian languages','Civic reporting · Photos and geolocation'][i]}</small>}</strong>
            <img src={project.cover} alt="" loading="lazy" />
            <span aria-hidden>↗</span>
          </button>)}
          <button onClick={()=>goTo(1)} className="advance">Scroll down or browse <span aria-hidden>→</span></button>
        </motion.div>
        <motion.div className="track" ref={track} style={still ? {x:0} : {x}}>
          {projects.map((project,i) => <button key={project.slug} className="project" data-product={project.slug}
            tabIndex={still||current===i+1?0:-1}
            aria-label={'Read case study for '+project.title} aria-haspopup="dialog"
            onClick={() => open(project)}
            onFocus={e => reveal(e.currentTarget)}>
            <span className="label">0{i+1} &nbsp; / &nbsp; {i===0?'Flagship · '+project.tags[0]:project.tags[0]}</span>
            <span className="project-title">{project.title}</span>
            <span className="project-question">{project.question}</span>
            <span className="outcome">{[
              'I founded and shipped a WhatsApp AI platform, negotiated pricing and onboarded paying customers.',
              'I built speech integrations for a marketplace serving nine Indian languages. Our team made the national Top 15 at the BHASHINI Hackathon.',
              'I connected geolocated photo reports with validation and issue tracking in a civic platform.'
            ][i]}</span>
            <span className="art" aria-hidden>
              <span>{['Conversation','Voice','Community'][i]}</span>
              <img src={project.cover} alt=""/>
              <span>{['WhatsApp → Retrieval → Handoff','Speech → Listing → Playback','Photo → Validation → Tracking'][i]}</span>
            </span>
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
    {active && <Detail work={active} show={change} close={close}/>}
  </section>
}
