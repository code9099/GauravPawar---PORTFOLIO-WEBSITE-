import { shapes, type performer } from './facial'
import * as T from 'three'
import { finish, part, surface } from './sculpt'

const { lerp, smoothstep, clamp } = T.MathUtils
const { abs, pow, sin, cos, PI } = Math

// The eye surface shrinks into the lash line during a blink. Project the iris
// in head space after morphing so it stays round, even through a half blink.
function cornea(side:number) {
  return new T.ShaderMaterial({
    uniforms:{
      gaze:{value:new T.Vector2()}, center:{value:side*.346}
    },
    vertexShader:`
      #include <common>
      #include <morphtarget_pars_vertex>
      uniform float center;
      varying vec2 eye, aperture;
      varying vec3 view;
      void main(){
        #include <begin_vertex>
        #include <morphtarget_vertex>
        eye=transformed.xy-vec2(center,.001);
        aperture=uv;
        view=normalize(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
      }`,
    fragmentShader:`
      uniform vec2 gaze;
      varying vec2 eye, aperture;
      varying vec3 view;
      float oval(vec2 p,vec2 size) {
        float d=length(p/size);
        return 1.-smoothstep(.65,1.2,d);
      }
      void main(){
        vec2 p=(eye-gaze)/.088;
        p.x *= 1.+abs(gaze.x)*.85;
        // Recessed iris seen through a rounded tear film.
        vec2 shift=.077*view.xy*(1.-smoothstep(.1,1.,length(p)));
        p-=shift;
        float r=length(p);
        float aa=max(fwidth(r)*.65,.012);
        float a=atan(p.y,p.x);
        float ridge=sin(49.*a+2.*sin(7.*r+9.*a))*.52+sin(87.*a-4.*r)*.29+sin(21.*a+2.*r)*.19;
        float light=smoothstep(-.3,.91,-p.y-.16*p.x);
        vec3 iris=mix(vec3(.175,.088,.062),vec3(.56,.311,.149),light);
        iris*=1.+.28*ridge*(1.-smoothstep(.07,.33,aa));
        iris+=vec3(.19,.098,.028)*exp(-abs(r-.56)*17.)*(.6+light);
        // Broken amber collarette and a cool outer ring under the cornea.
        float ring=.602+.032*ridge+.018*sin(a*13.);
        iris+=vec3(.14,.094,.04)*light*(1.-smoothstep(.012,.08+aa,abs(r-ring)));
        iris=mix(iris,vec3(.063,.041,.075),smoothstep(.805,.956,r));
        iris=mix(vec3(.052,.033,.057),iris,smoothstep(.528-aa,.528+aa,r));
        float x=abs(aperture.x*2.-1.);
        vec3 sclera=mix(vec3(.906,.846,.774),vec3(.68,.37,.294),x*x*x);
        vec3 c=mix(iris,sclera,smoothstep(.98-aa,.98+aa,r));
        c*=.99-.49*pow(aperture.y,3.)-.14*x*x;
        float tear=exp(-pow(abs(aperture.y-.058)*24.,2.));
        c+=vec3(.14,.16,.18)*tear*(1.-x*x);
        c+=vec3(.17,.14,.114)*(1.-smoothstep(.0,.07,aperture.y))*(1.-x*x);
        // Two reflected softboxes and a warm bounce. Their parallax is
        // independent of the painted iris, with a quieter secondary glint.
        vec2 h=p+shift+gaze*3.6+view.xy*.31;
        h.y-=h.x*.27;
        c+=vec3(.095,.128,.196)*oval(h-vec2(.08,.555),vec2(1.13,.48));
        c+=vec3(.836,.805,.748)*oval(h-vec2(-.25,.31),vec2(.166,.139));
        c+=vec3(.46,.51,.58)*oval(h-vec2(.025,.36),vec2(.069,.053));
        c+=vec3(.34,.252,.17)*oval(h-vec2(.51,-.44),vec2(.075,.109));
        gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
      }`
  })
}

export function makeEye(head:T.Group, side:number, depth:(x:number,y:number)=>number,actor?:ReturnType<typeof performer>) {
  const suffix=side===1?'Right':'Left'
  const pivot=new T.Group()
  pivot.name=side===1?'eye_right':'eye_left'
  pivot.position.set(.346*side,.002,.816)
  head.add(pivot)
  const shell=cornea(side)
  const moving:T.Mesh[]=[]
  function paired(mat:T.Material, build:(closed:boolean)=>T.BufferGeometry) {
    const open=build(false), shut=build(true)
    open.morphAttributes.position=[shut.attributes.position]
    open.morphAttributes.normal=[shut.attributes.normal]
    if(actor){
      const n=moving.length
      const p=open.attributes.position.clone()
      const uv=open.attributes.uv
      for(let i=0;i<p.count;i++){
        const v=uv.getY(i), arc=sin(PI*uv.getX(i))
        const lift=[.029-.039*v,-.01*(1-v),-.01,.029*(1-v),.029,-.007][n]
        p.setY(i,p.getY(i)+lift*arc)
      }
      p.name='squint'+suffix
      shut.attributes.position.name='blink'+suffix
      open.morphAttributes.position.push(p)
      open.morphAttributes.normal.push(open.attributes.normal)
      const alert=open.attributes.position.clone()
      alert.name='wide'+suffix
      for(let i=0;i<alert.count;i++){
        const v=uv.getY(i),arc=sin(PI*uv.getX(i))
        const dy=[.019*v,.019*(1-v),.019,0,0,.009][n]
        alert.setY(i,alert.getY(i)+dy*arc)
      }
      open.morphAttributes.position.push(alert)
      open.morphAttributes.normal.push(open.attributes.normal)
    }
    const mesh=part(head,open,mat)
    mesh.castShadow=false
    moving.push(mesh)
    shut.dispose()
  }
  // Canthi stay anchored. Most of the travel comes from the upper lid.
  function section(u:number,closed:boolean) {
    const t=2*u-1, arc=pow(Math.max(0,1-pow(abs(t),1.71)),.92)
    const x=.346+.211*t
    const center=.024*t-.006+.002*side
    const top=center+(.078+side*.003)*arc*(1-.195*t)
    const bottom=center-.054*arc*(1+.19*t)
    const seam=lerp(bottom,top,.185)
    return {x,arc,top:closed?seam:top,bottom:closed?seam:bottom}
  }
  paired(shell,closed=>surface(36,10,(u,v)=>{
    const {x,arc,top,bottom}=section(u,closed)
    const y=lerp(bottom,top,v)
    return [side*x,y,depth(x,y)+.009+arc*(.028+.01*v+(closed?.009:.022*sin(PI*v)))]
  },false,side<0))
  for(const upper of [true,false]) {
    const lid=finish('#ffffff',.75)
    lid.vertexColors=true
    const edge=finish(upper?'#30181c':'#914933',.69)
    paired(lid,closed=>surface(36,7,(u,v)=>{
      const {x,arc,top,bottom}=section(u,closed)
      const natural=section(u,false)
      const margin=upper?natural.top+.087*arc:natural.bottom-.057*arc
      const y=lerp(upper?top:bottom,margin,v)
      // Ease the bottom edge tangentially into the cheek instead of leaving a shelf.
      const roll=upper ? 1-v : (1-v)*(1-v)*(1+1.55*v)
      const z=depth(x,y)+.002+(.009+arc*(closed?.05:upper?.041:.03))*roll+(upper?.014:0)*arc*sin(v*PI)
      const tone=new T.Color(upper?'#984932':'#db9066').lerp(new T.Color('#bc704c'),v)
      tone.multiplyScalar(1+(upper?.18:.22)*sin(v*PI))
      return [side*x,y,z,tone]
    },false,(side<0)===upper))
    // Tapered lash margins follow both morphs exactly, including the tips.
    paired(edge,closed=>surface(42,3,(u,v)=>{
      const {x,arc,top,bottom}=section(u,closed)
      const y=(upper?top:bottom)+(v-.39)*arc*(upper?.017:.006)*(1+.46*u)
      const z=depth(x,y)+.014+arc*(closed?.055:upper?.047:.034)+.002*sin(v*PI)
      return [side*x,y,z]
    },false,side<0))
  }
  const crease=finish('#843c2d',.82)
  paired(crease,closed=>surface(32,2,(u,v)=>{
    const {x,arc,top}=section(.042+.94*u,false)
    const y=top+arc*((closed?.055:.048)+v*.006)
    return [side*x,y,depth(x,y)+(closed?.004:.009)+arc*(closed?.027:.033)]
  },false,side<0))

  const brow=surface(78,7,(u,v)=>{
    const x=.128+.538*u
    const arch=.203+.046*smoothstep(u,0,.6)+(.046+.011*side)*sin(u*PI)-.06*smoothstep(u,.66,1)+side*.009
    const w=(.077+.003*sin(61*u+v*3)+.002*cos(47*u))*pow(sin(PI*u),.37)*(1-.68*smoothstep(u,.47,1))
    const y=arch+w*(v-.4)
    const strength=pow(sin(PI*u),.42)
    const tone=new T.Color('#231e1c').lerp(new T.Color('#402c22'),v*.45+.21*sin(151*u-7*v))
    return [side*x,y,depth(x,y)+.007+strength*(.014+.021*sin(PI*v)),tone]
  },false,side<0)
  const velvet=finish('#ffffff',.84)
  velvet.vertexColors=true
  const browMesh=part(head,brow,velvet)
  browMesh.castShadow=false
  const browDrive=actor&&shapes(browMesh,['browInnerUp','browOuterUp'+suffix,'browDown'+suffix],(key,x,y,z)=>{
    const outer=smoothstep(abs(x),.16,.6)
    const dy=key==='browInnerUp'?.079*(1-outer):key.startsWith('browDown')?-.063*(1-.61*outer):.066*outer
    return [x,y+dy,z+depth(x,y+dy)-depth(x,y)]
  })
  return (blink:number,interest:number,driftX:number,driftY:number) => {
    const yaw=pivot.rotation.y, pitch=pivot.rotation.x
    const closure=lerp(clamp(.046+pitch*.62-interest*.052,0,.19),1,blink)
    const shut=actor?actor.set('blink'+suffix,closure):closure
    for(const mesh of moving){
      mesh.morphTargetInfluences![0]=shut
      if(actor)mesh.morphTargetInfluences![2]=(1-shut)*smoothstep(interest,.58,1.34)
      if(actor) mesh.morphTargetInfluences![1]=(1-shut)*Math.min(1,actor.weights['squint'+suffix]+.56*actor.weights['cheekSquint'+suffix])
    }
    if(actor&&browDrive){
      actor.set('browInnerUp',interest*.38)
      actor.set('browOuterUp'+suffix,interest*(side===1?.69:.43))
      actor.set('browDown'+suffix,.29*blink-.4*interest)
      browDrive(actor.weights)
    }
    shell.uniforms.gaze.value.set(yaw*.213+driftX,-pitch*.125+driftY)
    browMesh.position.y=actor?-.04*pitch:(side===1?.036:.019)*interest-.009*blink-.04*pitch
  }
}
