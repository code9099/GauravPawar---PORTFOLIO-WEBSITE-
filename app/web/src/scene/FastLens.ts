import { Effect, EffectAttribute, BlendFunction } from 'postprocessing'
import { Uniform } from 'three'

// A fallback for GPUs that cannot sustain the multi-pass blur. Gather a fixed
// disc of samples once, using the same highlights for the bloom contribution.
// The optical-axis distance and depth are both measured in world units.
const shader = /* glsl */ `
  uniform float subjectDistance;
  uniform float sharpRange;
  uniform float aperture;
  void mainImage(const in vec4 color, const in vec2 uv, const in float depth, out vec4 result) {
    float distanceToPlane = abs(-getViewZ(depth) - subjectDistance);
    float coc = smoothstep(.0, sharpRange, distanceToPlane);
    float radius = min(6.5, aperture * resolution.y / 900.0);
    vec2 offset = vec2(.0, 1.);
    mat2 turn = mat2(-.73737, .67549, -.67549, -.73737);
    vec3 glow = vec3(0.);
    vec3 disc = vec3(0.);
    for (int i=0; i<12; i++) {
      offset = turn * offset;
      float r = sqrt((float(i) + .5) / 12.);
      vec2 delta = offset * r * texelSize * max(1.4, coc * radius);
      vec3 sampleColor = texture2D(inputBuffer, uv + delta).rgb;
      disc += sampleColor;
      glow += sampleColor * smoothstep(.82, 1.22, dot(sampleColor, vec3(.213,.715,.072)));
    }
    vec3 rgb = mix(color.rgb, disc / 12., mix(.19,.94,coc));
    // Keep grain in this pass on slower devices, avoiding a second
    // full-window blend over the animated canvas and foreground type.
    float tick=floor(time*3.);
    vec3 p=fract(vec3(gl_FragCoord.xyx+tick)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    float noise=fract((p.x+p.y)*p.z)-.5;
    rgb += .065 * glow / 12.;
    rgb += noise*.056*min(rgb,max(vec3(0.),1.-rgb));
    result = vec4(rgb, color.a);
  }
`

export class FastLens extends Effect {
  constructor() {
    super('FastLens', shader, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ['subjectDistance',new Uniform(12)],
        ['sharpRange',new Uniform(1.95)],
        ['aperture',new Uniform(3.2)],
      ])
    })
  }
  focus(depth: number, range: number, bokeh: number) {
    this.uniforms.get('subjectDistance')!.value = depth
    this.uniforms.get('sharpRange')!.value = range
    this.uniforms.get('aperture')!.value = bokeh
  }
}
