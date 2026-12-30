import type { Point, Quad } from "./plane.ts";

/**
 * The opening photograph exists in three framings, one per screen shape. These
 * are the places in each where something live belongs, as shares of the picture
 * from its top left. They come from the camera that took it.
 */
export type Framing = {
  aspect: number;
  /** which part stays in view when the screen is a different shape */
  anchor: Point;
  paper: Quad; label: Quad; keys: Quad; recorder: Quad;
  reels: readonly [Point, Point];
  flame: Point; flameTop: Point;
  /** the volume knob, and its height as a share of the picture's width */
  knob: Point; knobSize: number;
};
export type FramingName = "wide" | "square" | "tall";

export const FRAMINGS: Record<FramingName, Framing> = {
  wide: {
    aspect: 1.77706, anchor: [0.24, 0.4],
    paper: [[0.52292, 0.20991], [0.82314, 0.25584], [0.8215, 0.86748], [0.47582, 0.80647]],
    label: [[0.1962, 0.57855], [0.3059, 0.54782], [0.31161, 0.61285], [0.20027, 0.64452]],
    keys: [[0.03236, 0.81031], [0.33888, 0.72079], [0.34404, 0.77706], [0.03368, 0.86887]],
    recorder: [[0.01932, 0.57116], [0.32572, 0.48646], [0.35247, 0.7717], [0.02546, 0.86838]],
    reels: [[0.23885, 0.63892], [0.27413, 0.62888]],
    flame: [0.37712, 0.14337],
    flameTop: [0.37314, 0.05947],
    knob: [0.3086, 0.533], knobSize: 0.0225,
  },
  square: {
    aspect: 1.00000, anchor: [0.42, 0.56],
    paper: [[0.44441, 0.2623], [0.76254, 0.28501], [0.75828, 0.64429], [0.38988, 0.61378]],
    label: [[0.36445, 0.6761], [0.49101, 0.66254], [0.49727, 0.70818], [0.36853, 0.72222]],
    keys: [[0.17372, 0.82597], [0.52864, 0.78607], [0.53442, 0.82607], [0.17434, 0.86714]],
    recorder: [[0.16219, 0.65823], [0.51398, 0.62108], [0.54379, 0.82215], [0.16463, 0.86536]],
    reels: [[0.41309, 0.72119], [0.45389, 0.71674]],
    flame: [0.30807, 0.18936],
    flameTop: [0.30142, 0.13681],
    knob: [0.4946, 0.652], knobSize: 0.024,
  },
  tall: {
    aspect: 0.50000, anchor: [0.5, 0.78],
    paper: [[0.20261, 0.25492], [0.90134, 0.27222], [0.88743, 0.6865], [0.10483, 0.66478]],
    label: [[0.53163, 0.76515], [0.80053, 0.75641], [0.81226, 0.80795], [0.53984, 0.81692]],
    keys: [[0.13352, 0.92136], [0.87591, 0.89637], [0.88645, 0.94056], [0.13598, 0.96611]],
    recorder: [[0.10343, 0.73433], [0.85069, 0.71033], [0.90564, 0.93611], [0.11482, 0.963]],
    reels: [[0.63398, 0.81818], [0.72028, 0.81534]],
    flame: [0.26183, 0.07984],
    flameTop: [0.25431, 0.02811],
    knob: [0.808, 0.7475], knobSize: 0.05,
  },
};

/** The same limits are used by the <picture> element and the stylesheet. */
export const framingFor = (width: number, height: number): FramingName => {
  const shape = width / height;
  return shape < 0.68 ? "tall" : shape < 1.45 ? "square" : "wide";
};
export const MEDIA = { tall: "(max-aspect-ratio: 68/100)", square: "(max-aspect-ratio: 145/100)" } as const;

/** How the picture sits when it fills a screen of this size. */
export function hang(f: Framing, width: number, height: number) {
  const w = Math.max(width, height * f.aspect), h = w / f.aspect;
  const left = (width - w) * f.anchor[0], top = (height - h) * f.anchor[1];
  const at = ([x, y]: Point): Point => [left + x * w, top + y * h];
  return { w, h, left, top, at, quad: (q: Quad) => q.map(at) as unknown as Quad };
}
export type Hung = ReturnType<typeof hang> & { framing: FramingName; f: Framing };
