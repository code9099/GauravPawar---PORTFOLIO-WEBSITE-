import { Component, lazy, Suspense, useCallback, useRef, useState, type ReactNode } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { profile } from './data/profile'
import { useStore } from './store'
import Resume from './ui/Resume'
import Works from './ui/Works'
import Grain from './ui/Grain'
import Orbit, { Star } from './ui/Orbit'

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

function Socials() {
  return <div className="socials">
    <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden>↗</span></a>
    <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden>↗</span></a>
  </div>
}

function Hero({ progress }: {progress: MotionValue<number>}) {
  const still = useStore(s => s.still)
  const setStill = useStore(s => s.setStill)
  const opacity = useTransform(progress, [0,.34], [1,0])
  const blur = useTransform(progress, [0,.34], ['blur(0px)','blur(14px)'])
  const titleY = useTransform(progress, [0,.45], [0,-52])
  const bodyY = useTransform(progress, [0,.45], [0,-24])
  const [first,...last] = profile.name.split(' ')
  return <section className="hero" id="home" aria-labelledby="name">
    <Orbit progress={progress}/>
    <motion.div className="chrome" style={still ? {} : {opacity}}>
      <header>
        <div className="brand" aria-hidden>G<i>P</i><Star/></div>
        <nav aria-label="Sections">
          <a href="#resume">Résumé</a>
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
    <motion.div className="about" style={still ? {} : {filter:blur,opacity}}>
      <div className="intro">
        <div className="edition label"><Star/> Portfolio <span/> 2026</div>
        <motion.h1 id="name" style={still ? {} : {y:titleY}}>{first} <em>{last.join(' ')}</em></motion.h1>
        <motion.p style={still ? {} : {y:bodyY}}>{profile.headline}</motion.p>
        <a href="#works" className="explore">Explore work
          <svg aria-hidden viewBox="0 0 24 24"><path d="M5 5 19 19M19 5V19H5" stroke="currentColor" strokeWidth="1.6" fill="none"/></svg>
        </a>
      </div>
    </motion.div>
    <motion.a href="#resume" className="scroll-cue" style={still ? {} : {opacity}}>
      <span><i/></span> Scroll
    </motion.a>
  </section>
}

function Contact() {
  const still=useStore(s=>s.still)
  const footer=useRef<HTMLElement>(null)
  const {scrollYProgress}=useScroll({target:footer,offset:['start end','end end']})
  const rise=useTransform(scrollYProgress,[.33,.95],[28,0])
  const turn=useTransform(scrollYProgress,[.16,1],[-58,0])
  const opacity=useTransform(scrollYProgress,[.29,.82],[0,1])
  return <footer ref={footer} id="contact">
    <motion.div className="invitation" style={still?{}:{y:rise,opacity}}>
      <motion.div className="beacon" aria-hidden style={still?{}:{rotate:turn}}><Star/></motion.div>
      <h2>Get in <em>touch</em></h2>
      <Socials/>
    </motion.div>
    <a className="back" href="#home">Back to top <span aria-hidden>↑</span></a>
  </footer>
}

export default function App() {
  const [webgl, setWebgl] = useState(supportsGL)
  const fail = useCallback(() => setWebgl(false), [])
  const still = useStore(s => s.still)
  const { scrollY } = useScroll()
  const progress = useTransform(scrollY, y => y / window.innerHeight)
  const scrim = useTransform(progress,[0,.68],[0,1])
  const rail = useTransform(progress,[.5,1.08],[0,1])
  const fog = useTransform(scrollY, y => {
    const el = document.getElementById('works')
    return el ? Math.max(0, Math.min(1, 1 - (el.offsetTop - y) / window.innerHeight)) : 0
  })
  return <div className={still ? 'still' : undefined} data-mode={still ? 'still' : webgl ? 'live' : 'poster'}>
    <div className="scene-bg" aria-hidden>
      {!still && webgl && <SceneBoundary fail={fail}><Suspense fallback={null}><Scene fail={fail}/></Suspense></SceneBoundary>}
    </div>
    <motion.div className="scrim" style={{opacity:scrim}} aria-hidden/>
    <motion.div className="glass-rail" style={{opacity:rail}} aria-hidden/>
    <motion.div className="fog" style={{opacity:fog}} aria-hidden/>
    <Grain/>
    <main>
      <Hero progress={progress}/>
      <Resume/>
      <Works/>
    </main>
    <Contact/>
  </div>
}
