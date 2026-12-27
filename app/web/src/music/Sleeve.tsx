import type { ReactNode } from 'react'
import { artists } from '../knowledge/music'
import './sleeve.css'

// Original typographic record sleeves. No artist artwork, logos or lettering is reproduced.
const art: Record<string, ReactNode> = {
  'seedhe-maut': <><b>SEEDHE</b><b>MAUT</b><i>Desi hip-hop</i><s/></>,
  '21-savage': <><b>21</b><i>SAVAGE</i><s/></>,
  'taylor-swift': <><b>Taylor</b><b>Swift</b><i>Side A &nbsp;·&nbsp; Side B</i></>,
  'olivia-rodrigo': <><b>{[...'olivia'].map((c, i) => <u key={i}>{c}</u>)}</b><b>{[...'rodrigo'].map((c, i) => <u key={i}>{c}</u>)}</b></>,
  house: <><b>On</b><b>repeat</b><i>GP &nbsp;/&nbsp; 33⅓</i></>,
}
export function Sleeve({ id }: { id: string }) {
  const artist = artists.find(a => a.id === id)
  // A newly added artist gets a plain sleeve set in the house type until one is drawn.
  return <span className={'sleeve ' + (art[id] ? id : 'plain')} aria-hidden><span>{art[id] ?? <><b>{artist?.name}</b><i>{artist?.genre}</i></>}</span></span>
}
