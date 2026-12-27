import { create } from 'zustand'
import { duck } from '../audio'

// Spotify's public iFrame API. No key, account or cost. The site only reflects
// the state this API reports: nothing here assumes that a song is playing.
// https://developer.spotify.com/documentation/embeds/references/iframe-api
interface Controller {
  loadUri(uri: string): void
  togglePlay(): void
  pause(): void
  destroy(): void
  addListener(name: 'ready', fn: () => void): void
  addListener(name: 'playback_update', fn: (e: { data: { isPaused: boolean; isBuffering: boolean; position: number } }) => void): void
}
interface Api { createController(el: HTMLElement, options: { uri: string; width: string; height: number }, fn: (c: Controller) => void): void }
declare global { interface Window { onSpotifyIframeApiReady?: (api: Api) => void } }

type Status = 'off' | 'loading' | 'ready' | 'playing' | 'paused' | 'failed'
export const usePlayer = create<{ status: Status; artist: string }>(() => ({ status: 'off', artist: '' }))
const status = (next: Status) => {
  if (usePlayer.getState().status === next) return
  usePlayer.setState({ status: next })
  duck(next === 'playing')
}
export const choose = (artist: string) => usePlayer.setState({ artist })

const source = 'https://open.spotify.com/embed/iframe-api/v1'
let api: Promise<Api> | undefined
let controller: Controller | undefined
let current = ''
let request = 0

function script() {
  return api ??= new Promise<Api>((resolve, reject) => {
    const el = document.createElement('script')
    const fail = () => { clearTimeout(timer); el.remove(); api = undefined; reject(new Error('Spotify player unavailable')) }
    const timer = setTimeout(fail, 9000)
    window.onSpotifyIframeApiReady = ready => { clearTimeout(timer); resolve(ready) }
    el.referrerPolicy = 'no-referrer'
    el.src = source
    el.async = true
    el.onerror = fail
    document.head.append(el)
  })
}
export async function load(host: HTMLElement, uri: string) {
  if (controller) {
    if (uri !== current) { current = uri; status('ready'); controller.loadUri(uri) }
    return
  }
  current = uri
  const id = ++request
  status('loading')
  const timer = setTimeout(() => { if (id === request && usePlayer.getState().status === 'loading') { unload(); status('failed') } }, 12000)
  try {
    const { createController } = await script()
    if (id !== request) return
    const slot = document.createElement('div')
    host.replaceChildren(slot)
    createController(slot, { uri: current, width: '100%', height: 152 }, made => {
      if (id !== request) return made.destroy()
      controller = made
      made.addListener('ready', () => { clearTimeout(timer); if (id === request && usePlayer.getState().status === 'loading') status('ready') })
      made.addListener('playback_update', ({ data }) => {
        if (id !== request) return
        if (data.isPaused) { if (['playing', 'paused'].includes(usePlayer.getState().status)) status('paused') }
        // Buffering at zero is a request, not a sound.
        else if (!data.isBuffering && data.position > 0) status('playing')
      })
    })
  } catch {
    clearTimeout(timer)
    if (id === request) status('failed')
  }
}
export function unload() {
  request++
  try { controller?.destroy() } catch { /* the frame is already gone */ }
  controller = undefined
  current = ''
  status('off')
}
export const toggle = () => controller?.togglePlay()
