import { NOISE_GLSL } from "./noise";

export const SKY_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize;
uniform float uTime, uHorizon, uSun, uSunY, uClouds, uGlow, uBreath, uSunX, uLetterOn, uLetterFade;
uniform vec3 uTop, uMid, uLow;
uniform vec4 uLetter;      // x, z, turn, aspect
uniform sampler2D uLetterImage;
${NOISE_GLSL}

float span, sunDisc;
vec3 sky(vec2 p){           // x centred in screen heights, y above the horizon 0..1
  float y = max(p.y, 0.0);
  vec3 c = mix(uLow, uMid, smoothstep(0.0,0.46,y));
  c = mix(c, uTop, smoothstep(0.34,1.0,y));
  float sy = uSunY + uBreath*0.07;
  vec2 d = (p - vec2(uSunX, sy))*vec2(1.0,span);
  float r = length(d*vec2(0.62,1.0));
  vec3 gold = mix(uLow, vec3(0.99,0.85,0.63), 0.72);
  c = mix(c, gold, (exp(-r*5.6)*0.50 + exp(-r*2.0)*0.16)*uSun);

  // cloud layers, seen from below and stretched toward the horizon
  vec2 q = vec2(p.x, 1.0)/(y*1.15+0.20);
  q = q*vec2(0.85,1.35) + vec2(uTime*0.0075, 0.0);
  float w = fbm3(q*0.55+4.0);
  vec2 k = q + vec2(w*1.6, w*0.7);
  float f = fbm5(k);
  float lit = fbm3(k + vec2(-(p.x-uSunX)*0.16, -0.24));
  float body = smoothstep(0.47,0.74,f)*uClouds*smoothstep(0.0,0.12,y);
  float rim = clamp((f-lit)*3.2+0.34, 0.0, 1.0);
  float near = exp(-length(d)*1.5);
  vec3 shade = mix(uMid*0.72, uTop*0.92, smoothstep(0.1,0.8,y));
  vec3 bright = mix(uLow*1.04, gold, near*uSun);
  c = mix(c, mix(shade, bright, rim*(0.35+0.65*near)*(0.3+0.7*uSun)), body*0.82);

  // the sun itself, softened by cloud
  float R = 0.044*(1.0+uBreath*0.45);
  float disc = smoothstep(R+0.004, R-0.004, length(d));
  c = mix(c, vec3(1.0,0.965,0.88), disc*sunDisc*smoothstep(0.72,1.0,uSun)*(1.0-body*0.55));
  return c;
}

void main(){
  float aspect = uSize.x/uSize.y;
  vec2 p = vec2((vUv.x-0.5)*aspect, vUv.y);
  span = max(1.0-uHorizon, 0.2);
  sunDisc = 1.0;
  float y = (p.y-uHorizon)/span;
  vec3 c;
  if(y >= 0.0 || uHorizon <= 0.0){
    c = sky(vec2(p.x, y));
  } else {
    // water: every row is a distance
    float down = uHorizon-p.y;
    float H = 0.5;
    float Z = H/(down+0.004);
    float X = p.x*Z;
    vec2 wv = vec2(X*2.4, Z*5.0);
    float t = uTime;
    float far = smoothstep(9.0,1.0,Z);
    float s1 = fbm3(wv+vec2(t*0.10,-t*0.32)), s2 = fbm3(wv*2.3+vec2(-t*0.16,-t*0.42)+9.0);
    float wave = (s1-0.5)*0.75+(s2-0.5)*0.45;
    vec2 L = vec2(X-uLetter.x, Z-uLetter.y);
    float ring = 0.0;
    if(uLetterOn > 0.5){
      float r = length(L*vec2(1.0,0.8));
      ring = sin(r*26.0-t*2.6)*exp(-r*2.4)*smoothstep(0.1,0.5,r)*uLetterFade;
      wave += ring*0.30;
    }
    float m = down/span;
    sunDisc = 0.0;       // the water breaks the disc into the path of light below
    vec3 r = sky(vec2(p.x + wave*0.05*far, m*1.05 + wave*0.16*(0.25+far)));
    c = mix(r*vec3(0.80,0.74,0.75), uMid*0.62, 0.20+0.22*smoothstep(0.0,0.5,m));
    // light lying on the water below the sun
    float path = exp(-abs(p.x-uSunX)*(5.5-3.6*smoothstep(0.0,0.35,down)))*uSun;
    float spark = smoothstep(0.52,0.80,s2*0.62+s1*0.38+ring*0.1);
    c += mix(uLow, vec3(1.0,0.88,0.66), 0.7)*path*(spark*0.46+0.09);
    c = mix(sky(vec2(p.x,0.01)), c, smoothstep(0.0,0.018,down));

    if(uLetterOn > 0.5){
      float ca = cos(uLetter.z), sa = sin(uLetter.z);
      vec2 l = mat2(ca,-sa,sa,ca)*L;
      l += wave*0.018;
      vec2 half_ = vec2(0.27, 0.27/uLetter.w);
      vec2 u = l/half_*0.5+0.5;
      vec2 e = min(u,1.0-u)*vec2(1.0,1.0/uLetter.w);
      float inside = smoothstep(0.0,0.006*Z,min(e.x,e.y)-0.012*noise(u*26.0));
      vec2 sh = abs(l+vec2(0.0,0.02))-half_;
      c *= 1.0-0.42*exp(-max(max(sh.x,sh.y),0.0)*20.0)*uLetterFade;
      if(inside > 0.0){
        vec3 pap = texture2D(uLetterImage,u).rgb;
        float lift = 0.86+wave*0.5+0.16*u.y;
        pap = pap*mix(vec3(1.0),uLow*1.15,0.42)*lift;
        pap = mix(pap, c, smoothstep(0.10,0.0,min(e.x,e.y))*0.42);
        c = mix(c, pap, inside*uLetterFade);
      }
    }
  }

  // before the sun: slow smoke, and the light of a fire just out of sight
  float dark = 1.0-smoothstep(0.0,0.5,uSun);
  float smoke = fbm5(vec2(p.x*1.6+uTime*0.018, p.y*1.3-uTime*0.035)+fbm3(p*2.0+uTime*0.02)*1.1);
  c += uLow*dark*smoothstep(0.42,0.85,smoke)*0.34;
  float fl = 0.82+0.18*noise(vec2(uTime*2.3,3.0));
  c += vec3(0.40,0.20,0.10)*uGlow*fl*exp(-length(vec2(p.x*0.5+0.25,p.y+0.16))*2.9)*0.30;

  float v = length((vUv-0.5)*vec2(0.9,1.0));
  c *= 1.0-smoothstep(0.42,1.0,v)*mix(0.55,0.24,uSun);
  // faded stock: less colour, softer blacks, coarser grain
  c = mix(vec3(dot(c,vec3(0.30,0.59,0.11))), c, 0.74);
  c = c*0.955 + vec3(0.012,0.010,0.009);
  float g = fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.0, vec2(12.9898,78.233)))*43758.5453);
  c += (g-0.5)*0.024;
  gl_FragColor = vec4(c,1.0);
}
`;
