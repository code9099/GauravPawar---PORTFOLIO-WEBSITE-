import * as T from 'three'
import { Effect, Pass, type EffectComposer } from 'postprocessing'

const pause = () => new Promise<void>(done => setTimeout(done))

/**
 * Link every program the first frame needs without freezing the page.
 * Drivers link in parallel, but reading a result back blocks for tens of
 * milliseconds, so results are collected one at a time with a gap for input.
 */
export async function warmUp(gl: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, lookup: () => EffectComposer | null) {
  // The composer attaches its effects a render or two after mounting.
  let composer = lookup()
  for (let i = 0; i < 40 && (composer?.passes.length ?? 0) < 2; i++) {
    await pause()
    composer = lookup()
  }
  const buffer = new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const plane = new T.PlaneGeometry(2,2), lens = new T.Scene(), screen = new T.Scene()
  plane.deleteAttribute('normal') // The composer's own triangle has none, and that is part of the key.
  const seen = new Set<object>()
  const add = (material: unknown, target: T.Scene) => {
    if (!(material instanceof T.ShaderMaterial) || seen.has(material)) return
    seen.add(material)
    target.add(new T.Mesh(plane,material))
  }
  // Passes and effects keep nested passes and spare materials as plain fields.
  const collect = (owner: object, target: T.Scene) => {
    if (seen.has(owner)) return
    seen.add(owner)
    if (owner instanceof Pass) add(owner.fullscreenMaterial,target)
    for (const value of Object.values(owner).flat()) {
      if (value instanceof Pass || value instanceof Effect) collect(value,lens)
      else add(value,lens)
    }
  }
  for (const pass of composer?.passes ?? []) collect(pass,pass.renderToScreen ? screen : lens)
  // Programs are keyed on their output, so match each one's real destination.
  const before = gl.getRenderTarget()
  try {
    gl.setRenderTarget(buffer)
    const work = [gl.compileAsync(scene,camera),gl.compileAsync(lens,camera)]
    gl.setRenderTarget(null)
    work.push(gl.compileAsync(screen,camera))
    gl.setRenderTarget(before)
    await Promise.all(work)
    // Avoid a chain of clamped timers for programs already linked by the driver.
    let start=performance.now()
    for (const program of gl.info.programs ?? []) {
      program.getUniforms()
      if(performance.now()-start>=6){
        await pause()
        start=performance.now()
      }
    }
  } finally {
    gl.setRenderTarget(before)
    plane.dispose()
    buffer.dispose()
  }
}
