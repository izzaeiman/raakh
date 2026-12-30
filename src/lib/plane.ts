/** Lays flat things onto surfaces in a photograph, using the four corners of each surface. */
export type Point = readonly [number, number];
export type Quad = readonly [Point, Point, Point, Point];

/** The 3x3 projection taking a w by h rectangle onto four corners, clockwise from the top left. */
export function project(w: number, h: number, [a, b, c, d]: Quad): number[] {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0];
  const dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
  return [
    (b[0] - a[0] + g * b[0]) / w, (d[0] - a[0] + k * d[0]) / h, a[0],
    (b[1] - a[1] + g * b[1]) / w, (d[1] - a[1] + k * d[1]) / h, a[1],
    g / w, k / h, 1,
  ];
}
export function through(m: readonly number[], x: number, y: number): Point {
  const z = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z];
}
export const toCss = (m: readonly number[]) =>
  `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]].map((v) => +v.toFixed(8)).join(",")})`;

const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** A natural width for type on this surface, so 16px still looks like 16px. */
export const widthOf = (q: Quad) => (length(q[0], q[1]) + length(q[3], q[2])) / 2;
