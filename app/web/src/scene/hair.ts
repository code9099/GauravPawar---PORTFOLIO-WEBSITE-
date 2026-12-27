import { tracing,plateShader } from './proofLayer'
import { v2 } from './facial'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { finish, oval, surface, part } from './sculpt'
import type { V3 } from '../data/focusPoints'

const {cos,sin,PI} = Math
// Sweep flattened locks along a combed guide. A stable radial frame avoids
// rolling the cross section when an S-shaped curl passes its inflection.
export function hair(head:T.Group) {
  const base=finish('#201e1d',.87)
  const wind = new T.Vector3()
  // Flex is quadratic along a lock. Roots stay fixed, lighter tips move
  // farther and the phase travels down each guide with a small delay.
  const material=new T.ShaderMaterial({
    uniforms:{inkPass:tracing,wind:{value:wind}},
    vertexShader:`
      attribute vec4 guide;
      uniform vec3 wind;
      varying vec2 comb; varying float localX;
      varying vec3 N, T, V;
      void main(){
        vec3 p=position;
        float t=uv.y, phase=guide.w;
        float wave=1.94*wind.x+phase-2.2*t;
        float flex=t*t*smoothstep(.08,1.,p.y+.23);
        p.x+=flex*(.004*sin(wave)+wind.y*(1.+.38*sin(phase)));
        p.y+=flex*(.004*cos(wave)+wind.z-.23*wind.y*cos(phase));
        p.z+=flex*(.35*wind.y+.31*wind.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        comb=uv;localX=p.x;
        N=normalMatrix*normal;
        T=normalMatrix*guide.xyz;
        V=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:plateShader+`
      varying vec2 comb; varying float localX;
      varying vec3 N, T, V;
      float sheen(vec3 tangent, vec3 halfway, float falloff) {
        float along=dot(tangent,normalize(halfway));
        return exp(-along*along*falloff);
      }
      void main(){
        vec3 n=normalize(N), view=normalize(V), tangent=normalize(T);
        float u=comb.x+.025*sin(comb.y*5.5+comb.x*4.)+.009*cos(comb.y*8.2+comb.x*17.);
        // Fade subpixel filaments, leaving broad ribbons at portrait distance.
        float footprint=fwidth(u);
        float fine=1.-smoothstep(.004,.019,footprint);
        float stripe=.43*sin(u*37.)+.31*cos(u*94.)+
          fine*(.32*sin(u*211.+comb.y*2.)+.21*sin(u*455.));
        float strand=1.+stripe*.32;
        float grain=sin(comb.x*11.+comb.y*.7);
        float rough=.85+.14*grain;
        float ridge=.5+.5*cos(6.283185*comb.x*2.);
        float expose=smoothstep(.01,.42,comb.y);
        float rim=pow(1.-max(0.,dot(view,n)),2.8);
        vec3 light=normalize(vec3(-.62,.88,.25));
        vec3 back=normalize(vec3(.78,.62,-.44));
        float key=max(0.,dot(n,light)), warm=max(0.,dot(n,back));
        vec3 cool=vec3(.35,.43,.65), sun=vec3(.98,.74,.59);
        float soft=sheen(tangent+.14*n,view+light,18.*rough);
        float sharp=sheen(tangent-.24*n,view+back,54.*rough+15.*sin(7.*u));
        vec3 c=vec3(.015,.011,.009)+vec3(.009,.008,.007)*n.y;
        c+=cool*key*(.079*soft+.021)+sun*warm*(.088*sharp+.059);
        c+=vec3(.034,.03,.025)*max(n.z,0.)*sheen(tangent+.21*n,view+light,31.);
        float silk=sheen(tangent+.07*stripe*n,view+light,87.);
        c+=vec3(.031,.033,.039)*silk*key*(.65+.35*stripe);
        c*=strand*(.31+.69*expose)*(.91+.1*ridge);
        c+=vec3(.07,.046,.031)*warm*sheen(tangent-.12*n,view+back,26.)*expose;
        c+=vec3(.028,.029,.037)*key*soft*fine*ridge;
        c+=rim*(sun*warm*.19+cool*key*.16);
        c=traceSurface(c,comb,vec2(4.,7.),.5+localX*.4,clamp(n.z,0.,1.));
        gl_FragColor=vec4(max(c,vec3(.002)),1.);
      }`
  })
  oval(head,base,[0,.62,-.228],[.938,.793,.898])
  oval(head,base,[0,.086,-.52],[.872,.963,.524])
  oval(head,base,[.017,.998,.078],[.863,.466,.697])
  const locks:T.BufferGeometry[]=[]
  let seed=130
  function lock(path:V3[], width:number, flat=.61, twist=0, root=.53) {
    const guide=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const back=path[0][2]<0
    const segments=path.length*(back ? 2 : 4)
    const angles=back || width<.025 ? 5 : width<=.095 ? 8 : 14
    const flow:number[]=[]
    const center=new T.Vector3(), tangent=new T.Vector3(), a=new T.Vector3(), b=new T.Vector3()
    const p=new T.Vector3(), normal=new T.Vector3()
    const offset=(seed++ * 2.44) % (2*PI)
    const g=surface(angles,segments,(u,t)=>{
      if (u===0) {
        guide.getPoint(t,center)
        guide.getTangent(t,tangent)
        normal.copy(center).sub(new T.Vector3(0,.415,-.14)).normalize()
        a.crossVectors(tangent,normal).normalize()
        b.crossVectors(tangent,a).normalize()
      }
      const angle=2*PI*u+.5*PI
      const r=width * Math.max(.002,sin(PI*t)) ** (t<.5 ? root : .74)
      const phi=twist*(t-.5)+.13*sin(t*5.2+offset)
      const x=r*cos(angle),y=r*flat*sin(angle)*(1+.19*cos(5*angle+offset+t*2.4)+.047*cos(angle*3+t*9.))
      p.copy(center).addScaledVector(a,x*cos(phi)-y*sin(phi)).addScaledVector(b,x*sin(phi)+y*cos(phi))
      if(!back) {
        // Bend the centreline and break up the silhouette without moving the roots.
        const lobe=Math.sin(PI*t)*Math.min(width,.19)
        p.y+=lobe*(.37*sin(offset+6.2*t)+.27*cos(t*10+offset*.5))
        p.x+=lobe*.19*cos(8*t+offset)
        p.z+=lobe*.26*sin(t*8+offset)
        p.y-=.047*T.MathUtils.smoothstep(p.y,1.04,1.82)
      }
      flow.push(tangent.x,tangent.y,tangent.z,offset)
      return [p.x,p.y,p.z,undefined,u*2+offset,t]
    },true)
    g.setAttribute('guide',new T.Float32BufferAttribute(flow,4))
    locks.push(g)
  }

  // Nape and temples grow from the crown in staggered layers.
  for(let i=-6;i<=6;i++) {
    const f=i/6, x=.84*f, z=-Math.sqrt(1-.85*f*f)
    lock([[x*.42,1.22,z*.52],[x*.65,.91,.92*z-.11],
      [x*.98,.408,z-.067],[x,-.079,z-.06],[x*.9,-.49+.18*Math.abs(f),.95*z-.048],
      [x*.76,-.811+.27*Math.abs(f),.78*z]],.16,.55,.4)
  }
  for(const s of [-1,1]){
    oval(head,base,[.779*s,.455,-.06],[.167,.574,.598])
    lock([[.641*s,.899,.29],[.819*s,.636,.401],[.861*s,.32,.318],[.84*s,.139,.28],[.83*s,-.203,.194]],.136,.58)
    for(let j=0;j<5;j++) {
      const z=j*.12
      lock([[.63*s,.87+.067*j,.456-z],[.894*s,.665+.049*j,.385-z],
        [(.902+.009*j)*s,.383,.186-z],[.915*s,.208,-.118-z*.7],
        [.772*s,-.24,-.311-z*.4]],.128,.67,.38)
    }
    lock([[s*.769,.85,.264],[s*.97,.62,.213],[s*.984,.39,-.096],[s*1.044,.333,-.168]],.108,.42)
    lock([[s*.668,.232,-.598],[s*.834,-.049,-.543],[s*.779,-.463,-.51],[s*.706,-.49,-.404]],.082,.67)
  }
  // Bridge the exposed rear cap in profile with swept, overlapping locks.
  if(v2) for(const sign of [-1,1]){
    for(let j=0;j<7;j++){
      const angle=.08+j*.215
      const strand=(latitude:number,drift:number):V3=>{
        const azimuth=angle+drift+.033*sin(j*2.7)
        return [sign*.959*cos(azimuth)*cos(latitude),
          .62+.81*sin(latitude),-.228-.922*sin(azimuth)*cos(latitude)]
      }
      lock([strand(1.34,-.24),strand(.99,-.12),strand(.61,.08),
        strand(.27,.19),strand(-.13,.15),strand(-.51,.22),strand(-.97,.4)],
        .142+.017*sin(j*3.8),.51,.24)
    }
  }
  // A high wave folds out over the left temple. Secondary ribbons and
  // flyaways are authored in the same guide space as the larger locks.
  lock([[.34,1.18,.24],[.14,1.45,.24],[-.21,1.57,.04],[-.59,1.48,-.16],[-.82,1.16,-.34]],.263,.69,.4)
  lock([[.34,1.18,.31],[.04,1.614,.23],[-.306,1.724,.21],[-.72,1.632,.01],[-.968,1.389,-.16]],.168,.48,-.5)
  lock([[.44,1.17,.36],[.186,1.498,.6],[-.143,1.613,.589],[-.55,1.57,.498],[-.951,1.33,.415],[-1.086,1.036,.23],[-1.026,.826,.197]],.242,.66,.82)
  lock([[.453,1.086,.45],[.145,1.211,.853],[-.168,1.435,.828],[-.506,1.46,.775],[-.943,1.24,.647],[-1.144,1.246,.403],[-1.22,1.41,.251]],.172,.55,-.62)
  lock([[.377,1.055,.546],[.137,1.058,.864],[-.211,1.174,.973],[-.545,1.23,.95],[-.832,1.115,.791],[-.97,.936,.565],[-.983,.719,.54]],.227,.57,.95)
  lock([[.366,.936,.594],[.163,.862,.846],[-.191,.88,1.014],[-.55,1.012,.999],[-.837,.935,.806],[-1.042,.751,.592],[-1.167,.874,.39]],.155,.62,-.76)
  lock([[.408,.912,.532],[.216,.832,.782],[-.106,.777,.948],[-.382,.852,.943],[-.65,.833,.864],[-.807,.672,.731],[-.792,.442,.617]],.132,.65,-.69)
  lock([[-.304,1.235,.782],[-.778,1.052,.766],[-.942,.797,.574],[-.856,.448,.431],[-.789,.143,.298]],.142,.62,.28)
  lock([[-.005,.883,.856],[-.266,.79,.958],[-.521,.735,.903],[-.654,.546,.794],[-.671,.398,.734],[-.599,.307,.749]],.096,.5,-1.01)
  lock([[-.113,.881,.891],[-.348,.793,.901],[-.538,.643,.881],[-.499,.445,.914],[-.424,.402,.894]],.032,.64,-.32)
  lock([[.298,.879,.724],[.176,.764,.956],[-.089,.672,.999],[-.236,.515,.994],[-.173,.365,.948],[-.035,.328,.936]],.064,.49,.84)
  lock([[.292,.882,.713],[.192,.769,.896],[-.024,.651,.97],[-.144,.503,.981],[-.055,.421,.943]],.023,.46,-.81)
  lock([[.296,1.241,.36],[-.083,1.676,.452],[-.394,1.786,.433],[-.831,1.653,.438],[-1.041,1.62,.228]],.063,.44,.22)
  lock([[.077,1.375,.47],[-.363,1.643,.715],[-.776,1.473,.718],[-1.026,1.432,.643],[-1.114,1.534,.469]],.056,.52,-.81)
  lock([[.16,1.098,.826],[-.082,1.285,1.036],[-.506,1.415,1.01],[-.941,1.222,.79],[-1.161,1.236,.633]],.074,.46,-.72)
  lock([[.168,1.05,.835],[-.212,1.084,1.094],[-.55,1.129,1.11],[-.942,.966,.846],[-1.108,.958,.669],[-1.199,1.067,.475]],.054,.49,-.23)
  lock([[-.579,1.366,.703],[-.98,1.194,.689],[-1.122,1.013,.538],[-1.105,.78,.399],[-1.01,.658,.36]],.092,.61,-.32)
  lock([[-.41,1.2,.757],[-.828,1.037,.941],[-1.046,.851,.728],[-1.171,.827,.609],[-1.257,.947,.583]],.033,.6,-.73)
  // Shorter outward sweep exposes the temple, the hinge and the right brow.
  lock([[.089,1.125,.368],[.424,1.398,.388],[.669,1.333,.124],[.853,1.092,-.086],[.92,.916,-.206]],.236,.59,.69)
  lock([[.194,.99,.608],[.409,1.208,.694],[.719,1.214,.605],[.906,1.032,.405],[.952,.741,.259],[1.073,.658,.123]],.203,.58,-.24)
  lock([[.211,.864,.688],[.491,1.032,.812],[.718,.929,.712],[.857,.698,.554],[1.011,.565,.358],[1.093,.631,.269]],.148,.58,.63)
  lock([[.166,.903,.694],[.41,.844,.812],[.641,.736,.692],[.732,.537,.557],[.787,.238,.445]],.121,.61,.73)
  lock([[.203,1.01,.571],[.504,1.309,.757],[.781,1.259,.626],[1.023,1.04,.469],[1.117,1.089,.362]],.069,.54,.58)
  lock([[.433,1.183,.678],[.777,1.06,.748],[.925,.822,.596],[1.03,.765,.422],[1.137,.848,.319]],.059,.51,-.6)
  lock([[.254,.971,.655],[.487,.883,.87],[.686,.699,.784],[.749,.529,.633],[.858,.447,.575]],.054,.47,.62)
  lock([[.382,1.242,.339],[.54,1.477,.464],[.837,1.409,.288],[.903,1.283,.233]],.051,.51)
  lock([[.276,1.159,.29],[.309,1.531,.304],[.096,1.66,.397],[-.145,1.654,.329]],.067,.46)
  // Broken contour at the crown, a few fine hairs against the light.
  lock([[.164,1.349,.339],[-.098,1.695,.293],[-.452,1.884,.307],[-.72,1.783,.211]],.018,.6)
  lock([[.082,1.515,.55],[-.433,1.786,.584],[-.745,1.708,.507],[-1.061,1.494,.364],[-1.19,1.559,.41]],.012,.81)
  lock([[-.488,1.309,.53],[-.941,1.33,.697],[-1.172,1.177,.638],[-1.27,1.256,.529]],.016,.68)
  lock([[.317,1.321,.373],[.574,1.497,.585],[.805,1.44,.497],[1.026,1.184,.331]],.012,.66)
  lock([[.469,.891,.679],[.712,.81,.827],[.883,.625,.624],[.952,.601,.451]],.011,.65)
  // Secondary ribbons lift from the swept wave and rejoin near the tips.
  lock([[.128,1.476,.49],[-.212,1.763,.646],[-.631,1.727,.583],[-.955,1.574,.586],[-1.137,1.615,.368]],.034,.46,-.43)
  lock([[.06,1.187,.907],[-.253,1.466,.998],[-.572,1.479,.94],[-.904,1.271,.857],[-1.14,1.29,.614]],.018,.48)
  lock([[.202,.93,.855],[-.12,.947,1.113],[-.598,1.083,1.091],[-.929,.937,.917],[-1.049,.794,.796]],.026,.52,-.48)
  lock([[.123,.775,.94],[-.219,.692,1.017],[-.338,.504,.946],[-.262,.394,.945]],.012,.6)
  lock([[.289,1.082,.714],[.586,1.342,.784],[.883,1.26,.62],[1.088,1.134,.497],[1.195,1.178,.363]],.027,.49)
  lock([[.418,1.054,.858],[.688,1.048,.845],[.955,.756,.572],[1.12,.764,.449]],.014,.55)
  // Loose ends double back over the broad guides around the part.
  lock([[.21,1.13,.69],[-.035,1.08,.93],[-.307,.976,1.056],[-.587,.988,1.015],[-.873,.893,.869],[-1.068,.647,.56],[-1.137,.694,.48]],.078,.61,-.84)
  lock([[-.41,1.125,.898],[-.845,.982,.792],[-1.071,.683,.54],[-.972,.445,.507],[-.91,.373,.535]],.056,.43,.92)
  lock([[.272,1.01,.719],[.114,.776,.972],[-.103,.671,1.002],[-.232,.445,.984],[-.1,.308,.989],[-.03,.354,.972]],.041,.49,.93)
  lock([[.355,1.084,.665],[.487,1.037,.83],[.764,.88,.747],[.977,.872,.563],[1.106,.976,.534]],.049,.51,-.62)
  // Stagger the part and break the crown into broader, overlapping waves.
  lock([[.49,.71,.56],[.41,.855,.758],[.531,.95,.842],[.818,.88,.731],[.928,.64,.527],[.862,.521,.444]],.113,.56,-.89)
  lock([[.239,1.25,.55],[-.017,1.53,.79],[-.4,1.594,.81],[-.751,1.396,.76],[-.921,1.183,.729],[-1.102,1.176,.542]],.093,.5,.83)
  lock([[.286,1.069,.75],[.063,1.222,.956],[-.31,1.304,1.033],[-.63,1.177,.952],[-.772,.931,.893],[-.988,.891,.698]],.056,.47,-.65)
  lock([[.168,.913,.841],[-.103,.904,1.012],[-.396,.76,1.026],[-.508,.563,.936],[-.43,.441,.912]],.044,.5,.52)
  lock([[.386,.995,.646],[.661,1.293,.726],[.966,1.228,.517],[1.048,.957,.47],[1.151,.862,.292]],.072,.59,.76)
  for(let i=0;i<4;i++) {
    const t=i/4
    lock([[.27,1.16,.515],[-.117,1.47+.26*t,.65],[-.56,1.486+.32*t,.666-.25*t],
      [-.984,1.338+.28*t,.446],[-1.207+.07*sin(i),1.373+.24*t,.356]],
      .009+.002*cos(i),.69)
    lock([[.124,1.19,.582],[.537,1.347+.12*t,.503],[.827,1.197+.21*t,.593],
      [1.012,1.097+.165*t,.533],[1.155+.043*sin(i),1.118+.23*t,.371 ]],.009,.73)
  }
  part(head,mergeGeometries(locks),material)
  locks.forEach(g=>g.dispose())
  return wind
}
