import { useEffect, useRef } from 'react'
import { artists, playlists, uri } from '../knowledge/music'
import { useStore } from '../store'
import { Sleeve } from './Sleeve'
import { choose, load, unload, usePlayer } from './player'
import './onrepeat.css'

const out = { target: '_blank', rel: 'noopener noreferrer' } as const

export default function OnRepeat({ page = false }: { page?: boolean }) {
  const Title = page ? 'h1' : 'h2'
  const { status, artist: chosen } = usePlayer()
  const artist = artists.find(a => a.id === chosen) ?? artists[0]
  const ready = useStore(s => s.player === 'ready')
  const Sub = Title === 'h1' ? 'h2' : 'h3' // Stays one level below the title on the page and in the layer.
  const host = useRef<HTMLDivElement>(null)
  const listening = status !== 'off' && status !== 'failed'
  useEffect(() => () => unload(), [])
  useEffect(() => {
    if (ready && artist.spotify && host.current) void load(host.current, uri(artist.spotify))
    // Only the preference and the chosen record load a player without another click.
  }, [ready, artist])
  const play = (url: string, id = artist.id) => { choose(id); if (host.current) void load(host.current, uri(url)) }
  return <div className="onrepeat" data-artist={artist.id} data-status={status}>
    <div className="masthead">
      <Title id="onrepeat-title">On <em>repeat</em></Title>
      <p>My life has a soundtrack.</p>
    </div>
    <div className="shelf" role="group" aria-label="Records">
      {artists.map(a => <button key={a.id} type="button" aria-pressed={a === artist} onClick={() => {
        choose(a.id)
        if (listening && a.spotify) play(a.spotify, a.id)
      }}>
        <Sleeve id={a.id}/><span>{a.name}</span>
      </button>)}
    </div>
    <section className="liner" key={artist.id} aria-label={artist.name}>
      <div className="pressing" aria-hidden><span className="disc"/><Sleeve id={artist.id}/></div>
      <div className="notes">
        <p className="genre">{artist.genre}</p>
        <Sub>{artist.name}</Sub>
        {artist.note && <p>{artist.note}</p>}
        {!!artist.tracks.length && <ol>{artist.tracks.map(t => <li key={t.title}>
          <span><strong>{t.title}</strong>{t.with && ' with ' + t.with}<small>{[t.album, t.year].filter(Boolean).join(', ')}</small>{t.note && <small>{t.note}</small>}</span>
          {t.spotify && <button type="button" onClick={() => play(t.spotify!)}>Cue it up</button>}
        </li>)}</ol>}
        <p className="elsewhere">
          {artist.spotify && <a href={artist.spotify} {...out}>Spotify ↗</a>}
          {artist.youtube && <a href={artist.youtube} {...out}>YouTube ↗</a>}
          {artist.website && <a href={artist.website} {...out}>Official site ↗</a>}
        </p>
      </div>
    </section>
    <section className="listen" aria-label="Listen">
      {!listening && <div className="consent">
        <button type="button" onClick={() => artist.spotify && play(artist.spotify)}>{status === 'failed' ? 'Try the player again' : 'Load the Spotify player'}</button>
        <p>{status === 'failed' ? 'The player didn’t load here. The links above open the same music on Spotify and YouTube.' :
          'This connects your browser to Spotify. Nothing plays until you press play. Without a signed-in account you’ll usually hear short previews.'}</p>
      </div>}
      <p className="player-state" role="status">{status === 'loading' ? 'Finding the record…' : status === 'ready' ? 'Ready. Press play in the player.' :
        status === 'playing' ? 'Now playing from Spotify' : status === 'paused' ? 'Paused' : ''}</p>
      <div ref={host} className="frame"/>
    </section>
    {!!playlists.length && <section className="playlists"><Sub>Playlists</Sub>{playlists.map(p => <p key={p.title}>
      <a href={(p.spotify ?? p.youtube)!} {...out}>{p.title} ↗</a>{p.note && ' ' + p.note}</p>)}</section>}
    <p className="credits">Sleeves are original designs for this site. Music and names belong to the artists.</p>
  </div>
}
