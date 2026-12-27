import catalogue from './music.json'

export interface Track {
  title: string; with: string; album: string; year: number | null
  spotify: string | null; youtube: string | null; note: string
  favourite: boolean | null; verified: boolean; source: string
}
export interface Artist {
  id: string; name: string; genre: string
  spotify: string | null; youtube: string | null; website: string | null
  artwork: string | null; note: string; favourite: boolean; verified: boolean; source: string
  tracks: Track[]
}
export interface Playlist { title: string; spotify: string | null; youtube: string | null; note: string; verified: boolean; source: string }

// Unverified rows stay in the file for the owner to finish and never reach the page.
const ok = (r: { verified: boolean; source: string }) => r.verified && !!r.source
export const artists = (catalogue.artists as Artist[]).filter(ok).map(a => ({ ...a, tracks: a.tracks.filter(ok) }))
export const playlists = (catalogue.playlists as Playlist[]).filter(ok)
export const names = artists.map(a => a.name).join(', ').replace(/, ([^,]*)$/, ' and $1')
// open.spotify.com/artist/id and the player's spotify:artist:id name the same thing.
export const uri = (url: string) => 'spotify:' + new URL(url).pathname.split('/').filter(Boolean).slice(-2).join(':')
