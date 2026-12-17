import { useMemo, useRef } from 'react'
import { useFrame,useThree } from '@react-three/fiber'
import { Color, MathUtils, type DirectionalLight, type Vector4,type Vector2 } from 'three'

// A seamless sweep lit from a high window. Paint in display values first,
// then convert to the same linear working space as the portrait.
const sweep = `
  varying vec2 v;
  uniform vec4 uState;
  uniform float stacked,ratio;
  uniform vec2 printPose;
  float hash(vec2 id) {
    vec3 p=fract(id.xyx*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
  }
  float wash(vec2 uv) {
    vec2 q=floor(uv), t=fract(uv);
    t=t*t*(3.-2.*t);
    return mix(mix(hash(q),hash(q+vec2(1,0)),t.x),
      mix(hash(q+vec2(0,1)),hash(q+1.),t.x),t.y)-.5;
  }
  void main() {
    float page=uState.x;
    float paper=smoothstep(.08,.97,page);
    float slate=smoothstep(3.,3.96,page);
    float contact=step(.5,uState.w);
    float answer=smoothstep(1.08,1.89,uState.w);
    vec2 uv=v-uState.yz*.009;
    float window=uv.x+.36*uv.y-.08*page;
    float sky=smoothstep(.15,1.12,window);
    float flag=smoothstep(.61,.97,window)-smoothstep(.99,1.45,window);
    // Screen-printed sun. Keep its radius in the short axis of the page.
    vec2 origin=mix(vec2(.71,.451),vec2(.505,.653),stacked);
    float scale=mix(min(.405,.252*ratio),min(.267,.461*ratio),stacked);
    origin=mix(origin,vec2(.5,.49),printPose.x);
    scale=mix(scale,.415*min(1.,ratio),printPose.x);
    vec2 q=(uv-origin)*vec2(ratio,1.)/scale;
    float d=length(q)+wash(v*430.)*.003;
    vec3 sheet=vec3(.971,.947,.878);
    vec3 cobalt=vec3(.088,.211,.756)+.043*uv.y;
    vec3 blue=mix(sheet,cobalt,1.-smoothstep(.995,1.,d));
    // Sparse halftone in the shadow of the ink.
    vec2 dots=mat2(.94,.342,-.342,.94)*gl_FragCoord.xy/5.;
    float tone=1.-smoothstep(.08,.31,length(fract(dots)-.5));
    blue+=tone*.063*smoothstep(.55,1.,d)*(1.-smoothstep(.98,1.,d));
    vec3 ivory=mix(vec3(.751,.818,.903),sheet,uv.x+.05);
    vec3 ink=mix(vec3(.168,.245,.666),vec3(.054,.101,.317),smoothstep(.16,.89,uv.x));
    ink+=.105*stacked*(uv.y-.3);
    vec3 stock=mix(mix(blue,ivory,paper),ink,slate);
    vec3 clay=mix(vec3(.951,.937,.894),vec3(.862,.752,.346),smoothstep(.35,1.31,window)*(.35+.43*answer));
    vec2 sun=(uv-mix(vec2(.722,.481),vec2(.5,.65),stacked))*vec2(ratio,1.);
    float lift=length(sun)/max(.01,scale);
    clay=mix(sheet,vec3(.97,.315,.152)+.035*answer,1.-smoothstep(.992,1.,lift+.135*(1.-answer)));
    stock=mix(stock,clay,contact);
    // Soft reflected light, a broad sweep of shade and two scales of paper tooth.
    float shade=smoothstep(.03,.45,uv.y+.18*uv.x);
    float fleck=wash(v*vec2(8.,6.))*.018+wash(v*vec2(86.,71.))*.014;
    stock+=fleck*.73+.006*flag-.02*(1.-shade);
    gl_FragColor=vec4(pow(stock,vec3(2.2)),1.);
  }`
const cool=new Color('#d7e5eb'), warm=new Color('#ffebdc')
type EnvProps = {compact:boolean; stacked:boolean; sky:Vector4;printPose:Vector2}
export default function Env({compact,stacked,sky,printPose}:EnvProps) {
  const {size}=useThree()
  const ratio=size.width/size.height
  const resolution=compact?512:1024
  const bounce=useRef<DirectionalLight>(null)
  const uniforms=useMemo(()=>({printPose:{value:printPose},ratio:{value:ratio},uState:{value:sky},stacked:{value:Number(stacked)}}),[sky,stacked,ratio,printPose])
  useFrame(()=>{
    if(!bounce.current) return
    const lift=MathUtils.smoothstep(sky.w,1.08,1.85)
    bounce.current.color.lerpColors(cool,warm,.48+lift*.36)
    bounce.current.intensity=2.11+.3*MathUtils.smoothstep(sky.x,3,4)+.19*lift
  })
  return <>
    <mesh frustumCulled={false} renderOrder={-100}>
      <planeGeometry args={[2,2]}/>
      <shaderMaterial depthWrite={false} uniforms={uniforms} fragmentShader={sweep}
        vertexShader={`varying vec2 v;
          void main(){v=uv; gl_Position=vec4(position.xy,1.,1.);}`}/>
    </mesh>
    <hemisphereLight args={['#edf6ff','#ded0be',1.45]} />
    {/* The key is split into a shadowed centre and a wrap from the window edge. */}
    <directionalLight color="#fff4ea" position={[-3.8,5.6,5.7]} intensity={1.89} castShadow
      shadow-mapSize={[resolution,resolution]} shadow-normalBias={.012} shadow-bias={-.00021}
      shadow-intensity={.39} shadow-radius={5.8}
      shadow-camera-left={-2.7} shadow-camera-right={2.7} shadow-camera-top={2.7} shadow-camera-bottom={-3.6} />
    <directionalLight color="#eef6ff" position={[-4,2,.1]} intensity={.7}/>
    <directionalLight ref={bounce} color="#e8edef" position={[4,2.1,-1.7]} intensity={2.11}/>
  </>
}
