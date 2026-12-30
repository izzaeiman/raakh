import { fbm, NOISE_GLSL } from "./noise.ts";

/**
 * Where a sheet has caught. Paper rarely burns all round at once: it takes at
 * one corner, sulks along an edge, and leaves the rest alone. Each spot is
 * u, v (from the bottom left), how fast it spreads, and how late it starts.
 */
const RESTING = [[1.02, -0.02, 0.8, 0], [1.03, 0.66, 1.15, 0.1], [0.3, -0.03, 1.25, 0.12]] as const;
const LIT = [[0.12, -0.06, 0.82, 0]] as const;

/**
 * How early each point of a sheet burns. A point is gone once `burn` passes
 * this value. The GLSL below mirrors it exactly.
 */
export function burnField(u: number, v: number, aspect: readonly [number, number], lit: number): number {
  const ax = u * aspect[0], ay = v * aspect[1];
  const n1 = fbm(ax * 2.6 + 3.1, ay * 2.6 + 1.7, 3) - 0.5;
  const n2 = fbm(ax * 11 + 7, ay * 11 + 2, 2) - 0.5;
  const from = (spots: readonly (readonly [number, number, number, number])[]) =>
    Math.min(...spots.map(([x, y, speed, late]) => Math.hypot((u - x) * aspect[0], (v - y) * aspect[1]) * speed + late));
  return from(RESTING) * (1 - lit) + from(LIT) * lit + n1 * 0.5 + n2 * 0.17;
}

export const aspectOf = (w: number, h: number): [number, number] => (w < h ? [1, h / w] : [w / h, 1]);

const glslSpots = (spots: readonly (readonly number[])[]) =>
  spots.map(([x, y, speed, late], i) => {
    const d = `length((s-vec2(${x.toFixed(3)},${y.toFixed(3)}))*uAspect)*${speed.toFixed(3)}+${late.toFixed(3)}`;
    return i ? `d = min(d, ${d});` : `float d = ${d};`;
  }).join(" ");

export const BURN_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uPaper;
uniform vec4 uSheet;      // the sheet inside the canvas: x, y, w, h (y up)
uniform vec2 uAspect;
uniform float uTime, uBurn, uLit, uFlame, uLight, uFade;
${NOISE_GLSL}
float resting(vec2 s){ ${glslSpots(RESTING)} return d; }
float lit(vec2 s){ ${glslSpots(LIT)} return d; }
float field(vec2 s){
  vec2 a = s*uAspect;
  float n1 = fbm3(a*2.6+vec2(3.1,1.7))-0.5, n2 = fbm2(a*11.0+vec2(7.0,2.0))-0.5;
  return mix(resting(s), lit(s), uLit) + n1*0.5 + n2*0.17;
}
void main(){
  vec2 s = (vUv-uSheet.xy)/uSheet.zw;
  vec2 a = s*uAspect;
  float f = field(s) - uBurn;
  bool on = s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0;

  vec3 col = vec3(0.0); float alpha = 0.0;
  if(on && f > 0.0){
    vec4 tex = texture2D(uPaper, s);
    vec3 paper = tex.rgb;
    float whole = tex.a;
    if(uLight > 0.5){
      // a flat page gets its creases and a hand-cut edge here; the photographed one already has them
      float relief = fbm3(a*3.0) - fbm3(a*3.0+vec2(0.05,0.07));
      paper *= vec3(0.98,0.93,0.84)*(0.90 + relief*0.8);
      vec2 e = min(s,1.0-s)*uAspect;
      whole *= smoothstep(0.0,0.004,min(e.x,e.y)-0.007*noise(a*19.0));
    }
    float rough = noise(a*34.0)-0.5, patchy = noise(a*5.0+9.0);
    // toasted, then black, then a broken grey line of ash
    float toast = exp(-f*(9.0+9.0*patchy));
    paper = mix(paper, paper*vec3(0.50,0.36,0.25), toast*0.95);
    paper = mix(paper, vec3(0.045,0.036,0.031), smoothstep(0.030+0.052*patchy, 0.006, f+rough*0.030));
    float ash = smoothstep(0.013,0.004,f)*smoothstep(0.50,0.72,noise(a*15.0+3.0));
    paper = mix(paper, vec3(0.34,0.32,0.30), ash*0.55);
    // a few short lengths of the edge are alive, and the life moves along slowly
    float alive = smoothstep(0.46,0.74, noise(a*4.6+vec2(uTime*0.055,-uTime*0.035)));
    float pulse = 0.55+0.45*noise(vec2(a.x*3.0+uTime*0.7,a.y*3.0));
    float ember = smoothstep(0.012,0.001,f+rough*0.008)*alive*pulse*uFlame;
    col = paper + ember*vec3(0.95,0.34,0.09) + exp(-f*26.0)*alive*pulse*uFlame*vec3(0.16,0.055,0.016);
    alpha = smoothstep(0.0,0.005,f)*whole;
    col *= alpha;
  }

  // one or two small flames at most, low and thin, where the edge is most alive
  if(uFlame > 0.02){
    float fire = 0.0;
    float jitter = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))) + uTime*19.0);
    for(int i=0;i<11;i++){
      float h = (float(i)+jitter)/11.0;
      float sway = (noise(vec2(a.x*4.0+h*2.2, a.y*2.0-uTime*1.1))-0.5)*0.085*h;
      vec2 q = s - vec2(sway, h*0.135)/uAspect, b = q*uAspect;
      float g = field(q) - uBurn;
      vec2 inside = smoothstep(vec2(0.0),vec2(0.05),q)*smoothstep(vec2(0.0),vec2(0.05),1.0-q);
      float where = smoothstep(0.50,0.78, noise(b*1.7+vec2(4.0+uTime*0.045,uTime*0.03)));
      float tongue = smoothstep(0.34+0.44*h, 0.86, fbm2(vec2(b.x*9.0, b.y*3.4-uTime*1.35)));
      fire += exp(-abs(g+0.004)*40.0)*inside.x*inside.y*where*tongue*(1.0-h)*(1.0-h*0.5);
    }
    fire = min(fire*mix(0.62,0.40,uLit)*uFlame, 1.0);
    vec3 flame = mix(vec3(0.34,0.13,0.045), vec3(0.82,0.47,0.19), smoothstep(0.04,0.42,fire));
    flame = mix(flame, vec3(0.97,0.83,0.58), smoothstep(0.40,0.95,fire));
    float fa = smoothstep(0.02,0.60,fire)*0.86;
    col = col*(1.0-fa*0.55) + flame*fa;
    alpha = max(alpha, fa*0.72);
  }
  gl_FragColor = vec4(col, alpha)*uFade;
}
`;
