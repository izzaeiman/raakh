/**
 * The world is the one sky behind every scene. Scroll, rituals and rooms only
 * ever move these numbers; SunsetWorld draws whatever they say. That is what
 * keeps the journey continuous from the first ember to the last light.
 */
export type RGB = readonly [number, number, number];

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;

type Sky = {
  at: number; top: RGB; mid: RGB; low: RGB;
  /** height of the horizon, as a share of the screen from the bottom */
  horizon: number;
  sun: number; sunY: number; clouds: number; embers: number; glow: number;
};

export const SKIES: Sky[] = [
  { at: 0.0, top: hex("#0f0d0c"), mid: hex("#171513"), low: hex("#1c1613"), horizon: -0.25, sun: 0, sunY: -0.2, clouds: 0.12, embers: 0.34, glow: 1 },
  { at: 0.25, top: hex("#141110"), mid: hex("#221914"), low: hex("#38241b"), horizon: -0.2, sun: 0, sunY: -0.15, clouds: 0.3, embers: 0.2, glow: 0.8 },
  { at: 0.45, top: hex("#1b1512"), mid: hex("#30231d"), low: hex("#633c2d"), horizon: -0.12, sun: 0.1, sunY: -0.08, clouds: 0.5, embers: 0.05, glow: 0.5 },
  { at: 0.62, top: hex("#2a1e1a"), mid: hex("#4d3026"), low: hex("#a3603f"), horizon: 0.0, sun: 0.3, sunY: 0.02, clouds: 0.75, embers: 0.05, glow: 0.3 },
  { at: 0.78, top: hex("#47302b"), mid: hex("#8a5140"), low: hex("#d98252"), horizon: 0.22, sun: 0.75, sunY: 0.1, clouds: 0.95, embers: 0.12, glow: 0.1 },
  { at: 1.0, top: hex("#94716d"), mid: hex("#d3a084"), low: hex("#f0c998"), horizon: 0.3, sun: 1, sunY: 0.15, clouds: 1, embers: 0, glow: 0 },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function skyAt(p: number): Omit<Sky, "at"> {
  const x = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < SKIES.length - 2 && x > SKIES[i + 1].at) i++;
  const a = SKIES[i], b = SKIES[i + 1];
  const t = (x - a.at) / (b.at - a.at);
  const s = t * t * (3 - 2 * t);
  const mix = (m: RGB, n: RGB): RGB => [lerp(m[0], n[0], s), lerp(m[1], n[1], s), lerp(m[2], n[2], s)];
  return {
    top: mix(a.top, b.top), mid: mix(a.mid, b.mid), low: mix(a.low, b.low),
    horizon: lerp(a.horizon, b.horizon, s), sun: lerp(a.sun, b.sun, s), sunY: lerp(a.sunY, b.sunY, s),
    clouds: lerp(a.clouds, b.clouds, s), embers: lerp(a.embers, b.embers, s), glow: lerp(a.glow, b.glow, s),
  };
}

export const world = {
  /** where scrolling says we are, 0 (night) to 1 (sunset) */
  scroll: 0,
  /** when 0..1, overrides scroll by this much with `heldAt` (rituals and rooms) */
  hold: 0,
  heldAt: 0,
  /** the sun sits off to one side, as a share of the screen's width */
  sunX: 0.64,
  /** 0..1, how far the breathing exercise lifts the sun */
  breath: 0,
  /** 0..1, quiets the drifting embers inside the side rooms */
  hush: 0,
  /** adds embers during the burning ritual */
  fire: 0,
  /** the letter on the water */
  letter: { on: 0, z: 1.2, x: 0, turn: 0, fade: 1, aspect: 0.72, lift: 0 },
  letterImage: null as HTMLCanvasElement | null,
  /** 1 is full detail. Falls when this device cannot keep up. */
  quality: 1,
  /** true when something opaque hides the sky, so it need not be drawn */
  covered: false,
};

export const progress = () => lerp(world.scroll, world.heldAt, world.hold);

/** Where the sun sits on screen, as fractions from the top left. */
export function sunOnScreen() {
  const s = skyAt(progress());
  return { x: world.sunX, y: 1 - (s.horizon + s.sunY * (1 - s.horizon) + world.breath * 0.05) };
}
