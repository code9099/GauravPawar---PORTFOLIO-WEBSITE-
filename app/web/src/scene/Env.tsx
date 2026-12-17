import { useMemo, useRef } from 'react'
import { useFrame,useThree } from '@react-three/fiber'
import { Color, MathUtils, type DirectionalLight, type Vector4 } from 'three'

const study=import.meta.env.DEV ? new URLSearchParams(location.search).get('study') : null
const tint=study==='paper'?'vec3(.934,.913,.854)':study==='butter'?'vec3(.90,.818,.52)':'vec3(.731,.79,.813)'
// A seamless sweep lit from a high window. Paint in display values first,
// then convert to the same linear working space as the portrait.
const sweep = `
  varying vec2 v;
  uniform vec4 uState;
  uniform float stacked,ratio;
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
    vec3 blue=${tint}+(.106*uv.y-.055);
    blue+=.036*sky-.067*flag;
    ${study==='press'? `
      vec2 centered=(uv-vec2(.706,.442))*vec2(ratio,1.);
      float d=length(centered);
      blue=mix(vec3(.953,.93,.865),vec3(.117,.241,.768),1.-smoothstep(.402,.405,d));
    `:study==='film'?`
      blue=mix(vec3(.068,.118,.152),vec3(.77,.416,.202),smoothstep(.56,.02,length(uv-vec2(.69,.56))));
    `:study==='folio'?`
      float split=smoothstep(.404,.406,v.x-.06*v.y+.001*wash(v*300.));
      blue=mix(vec3(.98,.76,.217),vec3(.782,.83,.804),split);
    `:''}
    vec3 ivory=mix(vec3(.792,.834,.842),vec3(.96,.94,.885),uv.x+.05);
    vec3 ink=mix(vec3(.356,.399,.407),vec3(.144,.168,.186),smoothstep(.16,.89,uv.x));
    ink+=.105*stacked*(uv.y-.3);
    vec3 stock=mix(mix(blue,ivory,paper),ink,slate);
    vec3 clay=mix(vec3(.951,.937,.894),vec3(.862,.752,.346),smoothstep(.35,1.31,window)*(.35+.43*answer));
    stock=mix(stock,clay,contact);
    // Soft reflected light, a broad sweep of shade and two scales of paper tooth.
    float shade=smoothstep(.03,.45,uv.y+.18*uv.x);
    float fleck=wash(v*vec2(8.,6.))*.018+wash(v*vec2(86.,71.))*.014;
    stock+=fleck+.012*flag-.036*(1.-shade);
    gl_FragColor=vec4(pow(stock,vec3(2.2)),1.);
  }`
const cool=new Color('#d7e5eb'), warm=new Color('#ffebdc')
type EnvProps = {compact:boolean; stacked:boolean; sky:Vector4}
export default function Env({compact,stacked,sky}:EnvProps) {
  const {size}=useThree()
  const ratio=size.width/size.height
  const resolution=compact?512:1024
  const bounce=useRef<DirectionalLight>(null)
  const uniforms=useMemo(()=>({ratio:{value:ratio},uState:{value:sky},stacked:{value:Number(stacked)}}),[sky,stacked,ratio])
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
