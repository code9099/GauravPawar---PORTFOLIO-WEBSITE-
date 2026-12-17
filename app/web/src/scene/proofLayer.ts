import type {MeshStandardMaterial} from 'three'

// A single horizontal ink pass over the same deformed surfaces. Work in
// parameter space so the rulings stretch with the mesh, including jaw motion.
export const tracing={value:0}
export const plateShader=`
  uniform float inkPass;
  vec3 traceSurface(vec3 color,vec2 st,vec2 pitch,float side,float lightness){
    if(inkPass<=0.)return color;
    float mask=smoothstep(side-.07,side+.07,inkPass*1.25-.11);
    vec2 uv=st*pitch;
    vec2 line=abs(fract(uv-.5)-.5)/max(fwidth(uv),vec2(.001));
    float edge=1.-smoothstep(.24,1.,min(line.x,line.y));
    vec3 ink=vec3(.005,.018,.136)+vec3(.018,.044,.32)*lightness;
    vec3 thread=mix(vec3(.161,.432,.79),vec3(.82,.83,.625),lightness);
    return mix(color,mix(ink,thread,edge*.74),mask);
  }
`

export function plate(material:MeshStandardMaterial,face:boolean){
  const previous=material.onBeforeCompile
  material.customProgramCacheKey=()=>face?'face-plate':'jacket-plate'
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer)
    shader.uniforms.inkPass=tracing
    shader.vertexShader='varying vec3 ruling;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'ruling=vec3(uv,transformed.x);\n#include <project_vertex>')
    shader.fragmentShader=plateShader+'varying vec3 ruling;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=traceSurface(outgoingLight,ruling.xy,${face?'vec2(152.,111.)':'vec2(7.,5.)'},
        .5+ruling.z*${face?'.49':'.23'},clamp(normal.z*.71+normal.y*.26,0.,1.));
      #include <opaque_fragment>`)
  }
}
