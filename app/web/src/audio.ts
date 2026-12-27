import { site } from './verse/routes'
import { useStore } from './store'

// The only place that makes sound outside the Spotify frame. One context, one
// ambience bed and short object cues, all behind the "Room sound" preference.
export type Bed = 'rain' | 'birds'
const beds: Record<Bed, { cutoff: number; level: number }> = {
  rain: { cutoff: 1900, level: .24 },
  birds: { cutoff: 2800, level: .12 },
}
const loops = new Map<Bed, AudioBuffer>()
let ctx: AudioContext | undefined
let master: GainNode | undefined
let playing: { name: Bed; gain: GainNode; stop: () => void } | undefined
let room: Bed | undefined
let ducked = false
// Browsers may let a same-site navigation autoplay. Wait for a gesture on this page anyway.
let gesture = false

function open() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
function start(name: Bed) {
  const context = open(), controller = new AbortController()
  const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain()
  filter.frequency.value = beds[name].cutoff
  gain.gain.value = 0
  source.connect(filter).connect(gain).connect(master!)
  if (name === 'rain') chime(890, .03, 1.2)
  playing = { name, gain, stop() {
    controller.abort()
    gain.gain.setTargetAtTime(0, context.currentTime, .12)
    setTimeout(() => { try { source.stop() } catch { /* never started */ } source.disconnect(); gain.disconnect() }, 700)
  } }
  // Blend the final two seconds into the intro, then loop past the crossfade.
  const seam = (buffer: AudioBuffer) => Math.min(2 * buffer.sampleRate, Math.floor(buffer.length / 4))
  const ready = loops.get(name)
  const loading = ready ? Promise.resolve(ready) : fetch(site('interiors/' + name + '.ogg'), { signal: controller.signal })
    .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() })
    .then(bytes => context.decodeAudioData(bytes))
    .then(buffer => {
      const n = seam(buffer)
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const samples = buffer.getChannelData(ch)
        for (let i = 0; i < n; i++) {
          const j = samples.length - n + i, t = i / n
          samples[j] = samples[j] * Math.cos(t * Math.PI / 2) + samples[i] * Math.sin(t * Math.PI / 2)
        }
      }
      loops.set(name, buffer)
      return buffer
    })
  loading.then(buffer => {
      if (controller.signal.aborted) return
      source.buffer = buffer
      source.loop = true
      source.loopStart = seam(buffer) / buffer.sampleRate
      source.start()
      gain.gain.setTargetAtTime(beds[name].level, context.currentTime, .45)
    })
    // A missing recording leaves a silent room, not a broken control.
    .catch(() => { if (playing?.gain === gain) playing = undefined })
}
function chime(frequency: number, level: number, length: number) {
  const context = open(), now = context.currentTime, tone = context.createOscillator(), gain = context.createGain()
  tone.frequency.value = frequency
  gain.gain.setValueAtTime(level, now)
  gain.gain.exponentialRampToValueAtTime(.0001, now + length)
  tone.connect(gain).connect(master!)
  tone.start(); tone.stop(now + length + .05)
}
function sync() {
  const wanted = useStore.getState().sound && gesture ? room : undefined
  if (playing && playing.name !== wanted) { playing.stop(); playing = undefined }
  if (wanted && !playing) start(wanted)
}
/** Set the ambience for a room. Returns a cleanup that fades it out. */
export function ambience(name: Bed) {
  room = name
  sync()
  return () => { room = undefined; sync() }
}
/** Lower the room while the embedded player reports that a song is running. */
export function duck(on: boolean) {
  ducked = on
  if (ctx && master) master.gain.setTargetAtTime(on ? .12 : 1, ctx.currentTime, .35)
}
export function cue(kind: 'cup' | 'page' | 'needle') {
  if (!useStore.getState().sound || !gesture || ducked) return
  if (kind === 'cup') return chime(1440, .025, .25)
  const context = open(), now = context.currentTime, gain = context.createGain()
  gain.connect(master!)
  gain.gain.setValueAtTime(.025, now)
  gain.gain.exponentialRampToValueAtTime(.0001, now + .25)
  const noise = context.createBufferSource(), band = context.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = kind === 'page' ? 2200 : 420
  noise.buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .25), context.sampleRate)
  const samples = noise.buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  noise.connect(band).connect(gain); noise.start()
}
useStore.subscribe((now, before) => { if (now.sound !== before.sound) sync() })
const unlock = () => { gesture = true; sync() }
window.addEventListener('pointerdown', unlock, { capture: true })
window.addEventListener('keydown', unlock, { capture: true })
// Silence follows the visitor out of a room, a hidden tab and the Back button cache.
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()) })
window.addEventListener('pagehide', () => { void ctx?.suspend() })
window.addEventListener('pageshow', e => { if (e.persisted && !document.hidden) void ctx?.resume() })
