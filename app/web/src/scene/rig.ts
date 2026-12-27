import * as T from 'three'
import { FPS, FRAMES_PER_NODE, lastFrame, timeline, type V3 } from '../data/focusPoints'
import { sculptInStages, type sculpt } from './portrait'

const stops = [
  { id: 'focus-0', focus: [0,.035,.93] as V3, height: 4.84, yaw: 26, roll: -3 },
  ...timeline,
  { id: 'focus-works', focus: [0,.16,.83] as V3, height: 5.48, yaw: -22, roll: 0 },
]

// Sample the orbit, rather than interpolating camera XYZ chords through the model.
async function procedural() {
  const {scene,animate,contact} = await sculptInStages()
  const cam = new T.PerspectiveCamera(23)
  cam.name = 'Camera'
  scene.add(cam)
  for (const stop of stops) {
    const node = new T.Object3D()
    node.name = stop.id
    node.position.fromArray(stop.focus)
    scene.add(node)
  }
  const keys = [...stops, { ...stops[0], yaw: 32 }]
  const times = [], positions = [], rotations = []
  const focus = new T.Vector3(), end = new T.Vector3()
  for (let frame = 0; frame <= lastFrame; frame++) {
    const i = Math.min(keys.length - 2, Math.floor(frame / FRAMES_PER_NODE))
    const t = frame / FRAMES_PER_NODE - i
    const a = keys[i], b = keys[i+1]
    const mix = (x:number,y:number) => T.MathUtils.lerp(x,y,t)
    focus.fromArray(a.focus).lerp(end.fromArray(b.focus),t)
    // Pull back to keep the thread between the hinge and embroidery in view.
    const reveal = i===1 ? Math.sin(t*Math.PI)**2 : 0
    const distance = (mix(a.height,b.height)+1.32*reveal) / (2 * Math.tan(T.MathUtils.degToRad(cam.fov / 2)))
    cam.rotation.set(0,T.MathUtils.degToRad(mix(a.yaw,b.yaw)),T.MathUtils.degToRad(mix(a.roll,b.roll)),'YXZ')
    cam.position.set(0,0,distance).applyQuaternion(cam.quaternion).add(focus)
    cam.translateY(mix(i === 0 ? -.345 : i >= timeline.length + 1 ? -.85 : 0, i >= timeline.length ? -.85 : 0))
    times.push(frame / FPS)
    positions.push(...cam.position.toArray())
    rotations.push(...cam.quaternion.toArray())
  }
  const clip = new T.AnimationClip('CameraAction',lastFrame / FPS,[
    new T.VectorKeyframeTrack('Camera.position',times,positions),
    new T.QuaternionKeyframeTrack('Camera.quaternion',times,rotations),
  ])
  return { scene, animate, contact, animations: [clip,contact.clip] }
}

type Asset = { scene: T.Group; animations: T.AnimationClip[] } & Partial<Pick<ReturnType<typeof sculpt>,'contact'|'animate'>>
function bind({scene, animations, animate, contact}: Asset, original: boolean) {
  const cameras: T.PerspectiveCamera[] = []
  scene.traverse(o => {
    if (o instanceof T.PerspectiveCamera) cameras.push(o)
    if (!original && o instanceof T.Mesh) o.castShadow = o.receiveShadow = true
  })
  const clip = animations.find(c => c.name === 'CameraAction')
  if (!clip || !Number.isFinite(clip.duration) || clip.duration * FPS <= timeline.length * FRAMES_PER_NODE)
    throw new Error('CameraAction must include a gallery segment')
  const bindings = clip.tracks.map(track => {
    const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name)
    const node = T.PropertyBinding.findNode(scene,nodeName)
    if (!(node instanceof T.Object3D) || !(propertyName in node) || !track.validate()) {
      throw new Error('Invalid track ' + track.name)
    }
    return {node, propertyName}
  })
  const camera = cameras.find(c => {
    const parents = new Set<T.Object3D>([c])
    c.traverseAncestors(o => parents.add(o))
    return bindings.some(b => b.propertyName === 'position' && parents.has(b.node))
  })
  if (!camera) throw new Error('No animated perspective camera')
  const points: T.Object3D[] = []
  for (const {id} of stops) {
    const point = scene.getObjectByName(id) ??
      (id === 'focus-0' ? scene.getObjectByName('focus-start') :
        id === 'focus-works' ? points[points.length - 1] : undefined)
    if (!point) throw new Error('Missing ' + id)
    points.push(point)
  }
  const eyes = ['eye_left','eye_right'].flatMap(name => {
    const obj = scene.getObjectByName(name)
    return obj ? [{obj, base: obj.quaternion.clone()}] : []
  })
  const mixer = new T.AnimationMixer(scene)
  const actions = animations.map(animation => {
    const action = mixer.clipAction(animation)
    action.setLoop(T.LoopOnce, 1).play()
    action.paused = true
    return action
  })
  const call=actions.find(a=>a.getClip().name==='ContactAction')
  const total = clip.duration * FPS
  if (import.meta.env.DEV) {
    let triangles = 0
    scene.traverse(o => {
      if (o instanceof T.Mesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
    })
    console.info('[portrait]',original ? 'Procedural preview' : 'Owner GLB',
      camera.name, clip.name, total, points.map(p=>p.name), eyes.length + ' eyes', triangles + ' triangles')
  }
  return { scene, animate, camera, actions, mixer, points, eyes, total, original, call, contact }
}

export function release(scene: T.Group) {
  const materials = new Set<T.Material>()
  const meshes = new Set<T.BufferGeometry>()
  scene.traverse(o => {
    if (!(o instanceof T.Mesh || o instanceof T.Line)) return
    if(o instanceof T.SkinnedMesh) o.skeleton.dispose()
    if(o instanceof T.InstancedMesh) o.dispose()
    meshes.add(o.geometry)
    for (const material of Array.isArray(o.material) ? o.material : [o.material]) materials.add(material)
  })
  meshes.forEach(g => g.dispose())
  materials.forEach(m => {
    for (const x of Object.values(m)) if (x instanceof T.Texture) x.dispose()
    m.dispose()
  })
}

export async function createRig() {
  if (import.meta.env.VITE_OWNER_MODEL === 'true') {
    let asset: Asset | undefined
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
      asset = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'models/me.glb')
      return bind(asset, false)
    } catch (err) {
      if (asset) release(asset.scene)
      if (import.meta.env.DEV) console.warn('Owner rig unavailable', err)
    }
  }
  return bind(await procedural(), true)
}
export type Rig = Awaited<ReturnType<typeof createRig>>
