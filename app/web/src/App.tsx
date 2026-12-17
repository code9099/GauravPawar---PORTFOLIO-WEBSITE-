import Directory from './verse/Directory'
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { profile } from './data/profile'
import { useStore } from './store'
import Press from './ui/Press'
import Resume from './ui/Resume'
import Works from './ui/Works'
import Grain from './ui/Grain'
import { Mark, Pencil, Title, Sticker } from './ui/Orbit'

const Scene = lazy(() => import('./scene/Scene'))

class SceneBoundary extends Component<{children: ReactNode; fail: () => void}> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.fail() }
  render() { return this.state.failed ? null : this.props.children }
}

function supportsGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const supported = !!gl?.getExtension('EXT_color_buffer_float')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return supported
  } catch { return false }
}

function Chapters(){
  const [visible,show]=useState(false)
  const [open,toggle]=useState(false)
  const trigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const update=()=>{
      show(scrollY>innerHeight*.58)
      if(scrollY<=innerHeight*.58)toggle(false)
    }
    update()
    window.addEventListener('scroll',update,{passive:true})
    return ()=>window.removeEventListener('scroll',update)
  },[])
  if(!visible) return null
  return <div className="chapters" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) toggle(false)}}
    onKeyDown={e=>{if(e.key==='Escape'){toggle(false);trigger.current?.focus()}}}>
    <button ref={trigger} onClick={()=>toggle(!open)} aria-expanded={open}><Mark/><span>{open?'Close':'Index'}</span><i aria-hidden>{open?'×':'≡'}</i></button>
    {open&&<nav aria-label="Chapter index">{[['home','Home'],['resume','Journey'],['works','Work'],['contact','Contact']].map(([id,title])=>
      <a key={id} href={'#'+id} onClick={()=>toggle(false)}>{title}</a>)}</nav>}
  </div>
}

function Socials() {
  return <div className="socials">
    <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden>↗</span></a>
    <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden>↗</span></a>
  </div>
}

function Hero({ progress, live }: {progress: MotionValue<number>; live:boolean}) {
  const still = useStore(s => s.still)
  const setStill = useStore(s => s.setStill)
  const opacity = useTransform(progress, [0,.34], [1,0])
  const blur = useTransform(progress, [0,.34], ['blur(0px)','blur(14px)'])
  const titleY = useTransform(progress, [0,.45], [0,-52])
  const bodyY = useTransform(progress, [0,.45], [0,-24])
  const [first,...last] = profile.name.split(' ')
  return <section className="hero" id="home" aria-labelledby="name">

    <motion.div className="chrome" style={still ? {} : {opacity}}>
      <header>
        <a className="brand" href="#home" aria-label="Gaurav Pawar, home"><Mark/></a>
        <nav aria-label="Sections">
          <Directory/>
          <a href="#resume">Journey</a>
          <a href="#works">Work</a>
          <a href="#contact">Contact <span aria-hidden>↗</span></a>
        </nav>
      </header>
      <div className="baseline">
        <Socials/>
        <button className="motion" type="button" aria-pressed={!still} aria-label="Enable motion" onClick={() => setStill(!still)}>
          <span aria-hidden><i/><i/><i/><i/><i/></span>Motion {still ? 'off' : 'on'}
        </button>
      </div>
    </motion.div>
    <div className="ink" aria-hidden>
      <svg viewBox="0 0 500 500" fill="currentColor">
        <path className="spark" d="M44 89Q48 122 74 127Q48 129 43 163Q40 130 12 126Q41 122 44 89"/>
        <path d="M15 78Q17 91 28 93Q17 95 15 108Q13 95 3 93Q13 90 15 78"/>
        <path fill="#fff6e3" d="M406 294Q408 316 425 318Q408 320 406 342Q403 316 386 318Q403 316 406 294"/>
        <g fill="none" stroke="#fff6e3" strokeWidth="4" strokeLinecap="round"><path d="M388 137L401 122M396 148L421 140M400 161L416 162"/></g>
      </svg>
    </div>
    <motion.div className="about" style={still ? {} : {filter:blur,opacity}}>
      <div className="intro">
        <Title/>
        <div className="nameplate"><motion.h1 id="name" style={still ? {} : {y:titleY}}>{first} <em>{last.join(' ')}<svg aria-hidden viewBox="0 0 332 31" fill="currentColor"><path d="M4 23Q95 -4 320 5Q337 6 327 10Q168 5 17 28Q1 31 4 23"/></svg></em></motion.h1><Sticker staticMode={!live}/></div>
        <motion.p style={still ? {} : {y:bodyY}}>{profile.headline}</motion.p>
        <div className="actions"><a href="#works" className="explore">Explore work
          <svg aria-hidden viewBox="0 0 24 24"><path d="M5 5 19 19M19 5V19H5" stroke="currentColor" strokeWidth="1.6" fill="none"/></svg>
        </a>
        <Press live={live}/>
        </div>
      </div>
    </motion.div>
    <motion.a href="#resume" className="scroll-cue" style={still ? {} : {opacity}}>
      <span><i/></span> Scroll to explore
    </motion.a>
  </section>
}

function Address() {
  const [status,setStatus]=useState('')
  const reset=useRef(0)
  const link=useRef<HTMLAnchorElement>(null)
  const copy=async()=>{
    try {
      await navigator.clipboard.writeText(profile.email)
      setStatus('Copied')
    } catch {
      if(!link.current)return
      const range=document.createRange()
      range.selectNodeContents(link.current!)
      const selection=window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      setStatus('Select & copy')
    }
    clearTimeout(reset.current)
    reset.current=window.setTimeout(()=>setStatus(''),2600)
  }
  return <div className="address">
    <a ref={link} href={'mailto:'+profile.email}>{profile.email}</a>
    <button aria-label="Copy email address" type="button" onClick={copy}>
      <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" fill="none">
        <rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H3V3H15V5"/>
      </svg><span role="status">{status}</span>
    </button>
  </div>
}

function Contact() {
  const still=useStore(s=>s.still)
  const footer=useRef<HTMLElement>(null)
  const {scrollYProgress}=useScroll({target:footer,offset:['start end','end end']})
  const rise=useTransform(scrollYProgress,[.33,.95],[28,0])
  const turn=useTransform(scrollYProgress,[.16,1],[-18,0])
  const opacity=useTransform(scrollYProgress,[0,.52],[.35,1])
  return <footer ref={footer} id="contact">
    <motion.div className="invitation" style={still?{}:{y:rise,opacity}}>
      <motion.div className="beacon" aria-hidden style={still?{}:{rotate:turn}}><Pencil/></motion.div>
      <h2>Oh hey, <em>it’s you.</em></h2>
      <p>Good ideas usually start with a conversation.</p>
      <Address/>
      <Socials/>
    </motion.div>
    <a className="back" href="#home">Back to top <span aria-hidden>↑</span></a>
  </footer>
}

export default function App() {
  const [webgl, setWebgl] = useState(supportsGL)
  const fail = useCallback(() => setWebgl(false), [])
  const still = useStore(s => s.still)
  // On a cold hash load the horizontal track has not measured its width yet.
  useEffect(()=>{
    const id=location.hash.slice(1)
    if(!['contact','works','resume','focus-1','focus-2','focus-3'].includes(id)) return
    const target=document.getElementById(id)
    if(!target) return
    const observer=new ResizeObserver(()=>target.scrollIntoView({behavior:'instant'}))
    observer.observe(document.body)
    const stop=()=>observer.disconnect()
    window.addEventListener('wheel',stop,{once:true})
    window.addEventListener('touchstart',stop,{once:true})
    window.addEventListener('keydown',stop,{once:true})
    const job=window.setTimeout(stop,1200)
    return ()=>{
      stop()
      clearTimeout(job)
      window.removeEventListener('wheel',stop)
      window.removeEventListener('touchstart',stop)
      window.removeEventListener('keydown',stop)
    }
  },[])
  const { scrollY } = useScroll()
  const progress = useTransform(scrollY, y => y / window.innerHeight)
  const scrim = useTransform(progress,[0,.68],[0,1])
  const fog = useTransform(scrollY, y => {
    const el = document.getElementById('works')
    return el ? Math.max(0, Math.min(1, 1 - (el.offsetTop - y) / window.innerHeight)) : 0
  })
  const paper=useTransform(()=>scrim.get()*(1-fog.get()))
  return <div className={still ? 'still' : undefined} data-mode={still ? 'still' : webgl ? 'live' : 'poster'}>
    <div className="scene-bg" aria-hidden>
      {!still && webgl && <SceneBoundary fail={fail}><Suspense fallback={null}><Scene fail={fail}/></Suspense></SceneBoundary>}
    </div>
    <motion.div className="scrim" style={{opacity:paper}} aria-hidden/>
    <motion.div className="fog" style={{opacity:fog}} aria-hidden/>
    <Grain/>
    <Chapters/>
    <main>
      <Hero progress={progress} live={webgl && !still}/>
      <Resume/>
      <Works/>
    </main>
    <Contact/>
  </div>
}
