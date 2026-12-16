import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, MathUtils, type DirectionalLight, type Vector4 } from 'three'

// A camera-space cyclorama. Distances are in viewport heights for a circular sun.
// The same fractional chapter as the camera drives colour and celestial parallax.
const skyFragment = `
  varying vec2 v;
  uniform vec4 uState;
  uniform float uAspect, uStacked, uTime;

  float seed(vec2 id) {
    vec3 p = fract(id.xyx * vec3(.1031,.103,.0973));
    p += dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float stars(vec2 uv) {
    vec2 st = uv*13.;
    vec2 id = floor(st);
    float l = seed(id);
    vec2 p = fract(st)-.15-.7*vec2(seed(id+1.3),seed(id-1.7));
    float pulse=.81+.19*sin(l*61.+uTime*(.5+l));
    return pulse*smoothstep(.23,1.,l)*.41*exp(-dot(p,p)*(710.+3600.*l));
  }
  void main(){
    float f = uState.x;
    float first = 1.-smoothstep(0.,.96,f);
    float gold = smoothstep(1.,2.,f)-smoothstep(2.,3.,f);
    float night = smoothstep(2.,4.,f);
    float stage = smoothstep(3.,4.,f);
    vec2 center = mix(vec2(.705,.504),vec2(.5,.643),uStacked);
    center.x = mix(mix(.215,.5,uStacked)+.11*stage,center.x,first);
    center.y += .045*sin(f*2.15);
    float contact=step(.5,uState.w);
    float lift=smoothstep(1.18,1.84,uState.w);
    center=mix(center,mix(vec2(.72,.497),vec2(.5,.672),uStacked),contact);
    vec2 scale = vec2(uAspect,1.);
    vec2 p = (v-center)*scale - uState.yz*.012;
    float radius = mix(.343,.225,uStacked) + .21*(1.-first-stage);
    radius-=contact*(.048-.025*lift);
    float r = length(p);
    float d = r-radius;
    vec3 haze = mix(vec3(.19,.44,.54),vec3(.51,.32,.20),gold);
    haze = mix(haze,vec3(.32,.295,.6),night);
    haze = mix(haze,vec3(.54,.264,.19),first);
    haze=mix(haze,mix(vec3(.34,.26,.58),vec3(.522,.223,.218),lift),contact);
    vec3 ink = vec3(.067,.079,.15);
    vec3 col = ink + vec3(.032,.035,.066)*(1.-v.y);
    col += (.17+.35*exp(-2.45*abs(p.y)))*haze*exp(-max(d,0.)*3.75);
    col += haze*.38*exp(-abs(d)*9.5);
    col += vec3(.16,.108,.129)*exp(-pow(abs(p.y+.105)*4.,2.))*exp(-abs(p.x)*1.8);
    col += stars((v-.5)*scale-uState.yz*.025+vec2(.022*f,.05*f+.003*sin(uTime*.33)))*vec3(1.,.82,.59);
    // A thin band of scattered light above the horizon. The scattering
    // tracks the disc as the key shifts from apricot to blue and back.
    float band=p.y+.09+p.x*.14;
    col+=vec3(.083,.058,.065)*exp(-abs(band)*14.-abs(d)*3.4);
    col+=haze*.15*exp(-abs(d)*54.);
    col *= 1.-.56*smoothstep(.19,.84,length((v-.5)*vec2(1.,1.24)));
    vec3 disc = mix(haze*1.49,vec3(1.18,.968,.746),smoothstep(-.94,1.1,p.y/radius));
    disc+=vec3(.27,.234,.146)*exp(-abs(d)*210.);
    disc+=vec3(.075,.041,.018)*exp(-abs(d)*23.);
    disc*=1.-.085*smoothstep(-.32,.49,p.x+.09*p.y);
    col = mix(col,disc,1.-smoothstep(-.002,.002,d));
    gl_FragColor = vec4(pow(max(col,vec3(.0)),vec3(2.2)),1.);
  }
`
const sunset=new Color('#ffb263'), starlight=new Color('#9dbbff')
type EnvProps = {compact:boolean; stacked:boolean; sky:Vector4}
export default function Env({ compact, stacked, sky }: EnvProps) {
  const {width,height} = useThree(s => s.size)
  const resolution = compact ? 512 : 1024
  const rim=useRef<DirectionalLight>(null)
  useFrame((_,dt)=>{
    uniforms.uTime.value+=Math.min(.08,dt)
    if(!rim.current) return
    const f=sky.x
    const cold=MathUtils.smoothstep(f,0,1)-MathUtils.smoothstep(f,1,2)+MathUtils.smoothstep(f,2,4)-.78*MathUtils.smoothstep(sky.w,1.1,1.82)
    rim.current.color.lerpColors(sunset,starlight,cold*.83)
    rim.current.intensity=7.54-2.85*cold
  })
  const uniforms = useMemo(() => ({
    uTime:{value:0},uState:{value:sky},uAspect:{value:width/height},uStacked:{value:Number(stacked)}
  }),[sky,width,height,stacked])
  return <>
    <mesh frustumCulled={false} renderOrder={-100}>
      <planeGeometry args={[2,2]} />
      <shaderMaterial depthWrite={false} uniforms={uniforms} fragmentShader={skyFragment}
        vertexShader={`varying vec2 v;
          void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }`} />
    </mesh>
    <hemisphereLight args={['#fff1f2','#97819a',1.13]} />
    <directionalLight color="#ffe2cd" position={[-3,4,5]} intensity={2.35} castShadow
      shadow-mapSize={[resolution,resolution]} shadow-normalBias={.009} shadow-bias={-.00025}
      shadow-intensity={.355} shadow-radius={3.1}
      shadow-camera-left={-2.7} shadow-camera-right={2.7} shadow-camera-top={2.7} shadow-camera-bottom={-3.6} />
    <directionalLight color="#91b8ff" position={[-5,2,-2]} intensity={3.2} />
    <directionalLight ref={rim} color="#ffb263" position={[4,2,-3]} intensity={7.8} />
  </>
}
