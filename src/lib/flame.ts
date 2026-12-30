import { NOISE_GLSL } from "./noise";

/** A single candle flame: blue at the root, hollow around the wick, and never quite still. */
export const FLAME_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uBreeze;
${NOISE_GLSL}
void main(){
  vec2 p = vec2((vUv.x-0.5)*1.0, (vUv.y-0.14)/0.72);
  float y = clamp(p.y,0.0,1.0);
  float lean = (noise(vec2(uTime*0.55,1.0))-0.5)*0.16*uBreeze + (noise(vec2(uTime*1.9,5.0))-0.5)*0.05*uBreeze;
  p.x -= lean*y*y + (noise(vec2(y*2.2-uTime*1.5,8.0))-0.5)*0.05*y;
  float tall = 0.92+0.10*noise(vec2(uTime*0.8,2.0));
  float t = p.y/tall;
  float w = 0.118*pow(max(t+0.045,0.0),0.48)*pow(max(1.0-t,0.0),0.62)*1.9;
  float d = abs(p.x)/max(w,0.001);
  float body = (1.0-smoothstep(0.55,1.12,d))*smoothstep(-0.05,0.03,p.y)*(1.0-smoothstep(0.90,1.0,t));
  float hollow = exp(-pow((t-0.13)/0.13,2.0))*exp(-d*d*2.2);
  vec3 c = mix(vec3(0.93,0.52,0.20), vec3(1.0,0.90,0.68), smoothstep(1.0,0.25,d)*smoothstep(0.02,0.30,t));
  c = mix(c, vec3(1.0,0.965,0.86), smoothstep(0.62,0.1,d)*smoothstep(0.22,0.42,t)*(1.0-smoothstep(0.62,0.95,t)));
  float a = body*(1.0-0.62*hollow)*smoothstep(-0.03,0.16,t+0.04);
  float root = (1.0-smoothstep(0.5,1.15,d))*exp(-pow((t-0.015)/0.055,2.0));
  c = mix(c, vec3(0.22,0.33,0.62), root*0.75); a = max(a, root*0.42);
  vec2 g = vec2(p.x*1.25,(p.y-0.45)*0.62);
  float glow = exp(-length(g)*7.5)*0.20*smoothstep(0.5,0.18,abs(vUv.x-0.5))*smoothstep(0.0,0.1,vUv.y)*smoothstep(1.0,0.86,vUv.y);
  gl_FragColor = vec4(c*a + vec3(0.80,0.47,0.22)*glow*(1.0-a), a + glow*0.5*(1.0-a));
}
`;
