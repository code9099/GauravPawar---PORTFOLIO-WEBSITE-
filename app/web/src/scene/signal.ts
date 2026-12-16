import * as T from 'three'
import { FRAMES_PER_NODE } from '../data/focusPoints'

// Signal to Star. Four threads leave the frame hinge and resolve on the
// cardinal points of the pin. Vertex parameters describe the whole trip,
// so reversing scroll never needs to replay or rewind a particle simulation.
export function signalToStar(root:T.Group,head:T.Group,pin:T.Mesh,enamel:T.MeshStandardMaterial) {
  const parameters:number[]=[], uv:number[]=[], indices:number[]=[]
  for(let lane=0;lane<4;lane++){
    for(const sprite of [0,1]) {
      const steps=sprite?1:56
      for(let j=0;j<=steps;j++){
        const k=parameters.length/3
        for(const side of [-1,1]) {
          parameters.push(lane,j/steps,sprite)
          uv.push(j/steps*2-1,side)
        }
        if(j<steps) indices.push(k,k+1,k+2,k+1,k+2,k+3)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(parameters,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const start=new T.Vector3()
  const phase=new T.Vector2()
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    uniforms:{phase:{value:phase},hinge:{value:start},badge:{value:pin.matrixWorld}},
    vertexShader:`
      uniform vec2 phase;
      uniform vec3 hinge;
      uniform mat4 badge;
      varying vec2 st;
      varying float glow, sprite;
      vec3 path(float s,float lane){
        float a=lane*1.57079633;
        vec3 end=(badge*vec4(.09*cos(a),.111*sin(a),.027,1.)).xyz;
        float fan=sin(s*3.141593);
        vec3 p=mix(hinge,end,s);
        p.x+=fan*(.47+.275*sin(5.7*s+lane*1.22));
        p.z+=fan*(.256+.109*cos(5.7*s+lane*1.22));
        return (viewMatrix*vec4(p,1.)).xyz;
      }
      void main(){
        float lane=position.x;
        sprite=position.z;
        st=uv;
        float front=smoothstep(.012*lane,.87+.035*lane,phase.x);
        float trail=.49*smoothstep(.01,.38,phase.x)*(1.-smoothstep(.76,1.,phase.x));
        float s=mix(max(0.,front-trail),front,sprite>.5?1.:position.y);
        vec3 p=path(s,lane);
        glow=phase.y;
        if(sprite>.5){
          p.xy+=st*.091;
          glow*=.26+.74*smoothstep(.016,.19,phase.x);
          glow*=1.-.69*smoothstep(.88,.99,phase.x);
        } else {
          vec2 along=normalize(path(s+.001,lane).xy-p.xy);
          p.xy+=vec2(-along.y,along.x)*st.y*.0065;
          glow*=smoothstep(-1.,.89,st.x)*(1.-smoothstep(.81,1.,phase.x));
        }
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float glow, sprite;
      void main(){
        vec2 d=abs(st);
        float core, haze;
        if(sprite>.5) {
          float r=length(d);
          core=1.65*exp(-r*r*73.)+.4*exp(-d.x*d.y*216.-r*4.7);
          haze=.72*exp(-r*r*5.7);
        } else {
          core=.77*exp(-d.y*d.y*8.);
          haze=.24*(1.-d.y);
        }
        vec3 ember=core*vec3(1.9,1.32,.69)+haze*vec3(1.,.33,.053);
        gl_FragColor=vec4(ember*glow,1.);
      }`
  })
  material.forceSinglePass=true
  const paths=new T.Mesh(geometry,material)
  paths.frustumCulled=false
  paths.name='SignalToStar'
  paths.renderOrder=2
  root.add(paths)
  const {smoothstep}=T.MathUtils
  return (frame:number,t:number)=>{
    const f=frame/FRAMES_PER_NODE
    const active=smoothstep(f,.86,1.02)*(1-smoothstep(f,2,2.28))
    const hit=smoothstep(f,1.79,1.99)*(1-smoothstep(f,2,2.42))
    enamel.emissiveIntensity=1+hit*(1.72+.38*Math.sin(t*2.45))
    paths.visible=active>0
    if(!paths.visible) return
    pin.updateWorldMatrix(true,false)
    head.localToWorld(start.set(.707,.074,.924))
    phase.set((f-1)*.994,active)
  }
}
