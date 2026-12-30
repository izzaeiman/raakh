/**
 * One small table of random numbers drives every organic shape in Raakh: the
 * edge of the fire, the clouds and the water. The shaders read it as a texture
 * and the particle system reads it here, so sparks leave from exactly where
 * the paper is burning.
 */
export const NOISE_SIZE = 256;

export const noiseTable: Uint8Array = (() => {
  const t = new Uint8Array(NOISE_SIZE * NOISE_SIZE);
  let s = 0x2f6e2b1;
  for (let i = 0; i < t.length; i++) {
    s = (s + 0x6d2b79f5) | 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    t[i] = (r ^ (r >>> 14)) & 255;
  }
  return t;
})();

const at = (x: number, y: number) => noiseTable[(y & 255) * NOISE_SIZE + (x & 255)] / 255;

export function noise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
  const b = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
  return a * (1 - fy) + b * fy;
}

export function fbm(x: number, y: number, octaves: number): number {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x, y);
    total += amp;
    amp *= 0.5;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
  }
  return sum / total;
}

export const NOISE_GLSL = /* glsl */ `
uniform sampler2D uNoise;
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return texture2D(uNoise, (i+f+0.5)/256.0).r;
}
float fbm2(vec2 p){ float a = 0.667*noise(p); return a + 0.333*noise(p*2.03+vec2(17.1,9.2)); }
float fbm3(vec2 p){
  float s = 0.571*noise(p); p = p*2.03+vec2(17.1,9.2);
  s += 0.286*noise(p); p = p*2.03+vec2(17.1,9.2);
  return s + 0.143*noise(p);
}
float fbm5(vec2 p){
  float s = 0.0, a = 0.516;
  for(int i=0;i<5;i++){ s += a*noise(p); a *= 0.5; p = p*2.03+vec2(17.1,9.2); }
  return s;
}
`;
