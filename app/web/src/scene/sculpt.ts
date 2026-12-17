import * as T from 'three'
import type { V3 } from '../data/focusPoints'

export function finish(color:string,roughness=.64,metalness=0) {
  const material=new T.MeshStandardMaterial({color,roughness,metalness})
  // Broad, cool window reflection on grazing angles. Keep shadows coloured.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);
      vec3 edge = mix(vec3(.038,.054,.067),vec3(.14,.138,.121),smoothstep(-.8,.5,normal.x));
      // Soft fabric picks up the environment broadly. Specular trim gets
      // a narrow glancing edge, with a warm bounce at skin roughness.
      float cloth = smoothstep(.78,.93,roughness);
      float skin = smoothstep(.52,.69,roughness)*(1.-smoothstep(.76,.85,roughness));
      edge = mix(edge,vec3(.24,.093,.052),skin*.7);
      outgoingLight += edge*rim*(.44+.16*normal.y+.18*cloth);
      outgoingLight += metalness*vec3(.26,.24,.17)*pow(rim,2.);
      outgoingLight = outgoingLight*.96+vec3(.004,.005,.006);
      #include <opaque_fragment>
    `)
  }
  return material
}

export function part(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: V3 = [0,0,0]) {
  const mesh = new T.Mesh(geometry,material)
  mesh.position.set(...at)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

export function oval(parent: T.Object3D, material: T.Material, at: V3, scale: V3) {
  const size = Math.max(...scale) > .26 ? 28 : 16
  const shape = part(parent,new T.SphereGeometry(1,size,size/2),material,at)
  shape.scale.set(...scale)
  return shape
}

// The seams of closed sections share vertices. UVs are only used on open patches.
type Sample = (u: number, v: number) => [number, number, number, T.Color?, number?, number?]
export function surface(nx: number, ny: number, sample: Sample, closed = false, reverse = false) {
  const pos: number[] = [], index: number[] = [], rgb: number[] = [], uv: number[] = []
  const stride = closed ? nx : nx + 1
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i < stride; i++) {
      const [x,y,z,c,u,v] = sample(i/nx,j/ny)
      pos.push(x,y,z)
      if (c) rgb.push(c.r,c.g,c.b)
      uv.push(u ?? i/nx,v ?? j/ny)
      if (j < ny && i < nx) {
        const a = j*stride+i, b = j*stride+(i+1)%stride
        if (reverse) index.push(b,a,a+stride,b,a+stride,b+stride)
        else index.push(a,b,a+stride,b,b+stride,a+stride)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if (rgb.length) g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function line(parent: T.Object3D, mat: T.Material, path: V3[], radius: number, taper = 0, closed = false) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)),closed)
  const n = path.length > 24 ? path.length : path.length*4
  const geo = new T.TubeGeometry(curve,n,radius,8,closed)
  if (taper) {
    const p = geo.attributes.position, v = new T.Vector3()
    for (let i=0;i<=n;i++) {
      const center = curve.getPointAt(i/n)
      const r = Math.max(.002,Math.sin(Math.PI*i/n)) ** taper
      for (let j=0;j<9;j++) {
        const k = 9*i+j
        v.fromBufferAttribute(p,k).sub(center).multiplyScalar(r).add(center)
        p.setXYZ(k,v.x,v.y,v.z)
      }
    }
    geo.computeVertexNormals()
  }
  return part(parent,geo,mat)
}

export function form(parent: T.Object3D, mat: T.Material, rows: V3[], shift = 0) {
  const profile = new T.CatmullRomCurve3(rows.map(p=>new T.Vector3(...p)))
  return part(parent,surface(56,rows.length*3,(u,v)=>{
    const r = profile.getPoint(v)
    return [r.x*Math.sin(2*Math.PI*u), r.y, shift+r.z*Math.cos(2*Math.PI*u)]
  },true),mat)
}
