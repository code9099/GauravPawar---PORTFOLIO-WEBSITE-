import { artists } from '../knowledge/music'
import { site } from '../verse/routes'
import { Sleeve } from '../music/Sleeve'
import './interlude.css'

// Genuine photographs from the Memory Wall, chosen because Gaurav is the only person in frame.
const prints = [
  ['05', 'Gaurav standing on snow in a pine forest'],
  ['06', 'Gaurav sitting on a mountain road with a dog'],
  ['11', 'Gaurav speaking at the VIPS podium'],
] as const
const photo = (id: string) => site('personal/' + id + '-thumb.webp')

// Two objects on the desk beside the portrait. Each is one link with its own destination.
export function Keepsakes() {
  return <>
    <a className="keepsake photo" href={site('achievements/')}>
      <span className="snap"><img src={photo('05')} width="480" height="640" alt=""/></span>
      <span className="tag">Life in photographs <span aria-hidden>↗</span></span>
    </a>
    <a className="keepsake record" href="#on-repeat">
      <span className="cover"><span className="disc" aria-hidden/><Sleeve id="house"/></span>
      <span className="tag">On repeat <span aria-hidden>↗</span></span>
    </a>
  </>
}

export default function Interlude() {
  return <section id="life" className="interlude" aria-labelledby="life-title">
    <p className="creed">An engineer by training. <em>A curious mind by nature.</em></p>
    <a className="album" href={site('achievements/')}>
      <div className="album-prints">{prints.map(([id, alt]) =>
        <span key={id} className="snap"><img src={photo(id)} alt={alt} loading="lazy" width="480" height="640"/></span>)}</div>
      <div className="album-copy">
        <p className="label">04 / 05 &nbsp; Off the clock</p>
        <h2 id="life-title">Life in <em>photographs</em></h2>
        <p>Every photograph holds a story.</p>
        <span className="go">Enter the Memory Wall <span aria-hidden>→</span></span>
      </div>
    </a>
    <a className="crate" href="#on-repeat">
      <div className="crate-copy">
        <h2>On <em>repeat</em></h2>
        <p>My life has a soundtrack.</p>
        <span className="go">Flip through the records <span aria-hidden>→</span></span>
      </div>
      <div className="crate-row" aria-hidden>{artists.map(a => <Sleeve key={a.id} id={a.id}/>)}</div>
    </a>
  </section>
}
