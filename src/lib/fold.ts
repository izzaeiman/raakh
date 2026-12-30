/**
 * The paper aeroplane is a real folded sheet, not a drawing of one. Each face
 * of the sheet is turned around its crease in 3D, then flattened to the screen.
 *
 * The sheet is `w` half-wide and `h` tall, nose at the top centre (0, h).
 */
export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
export type Face = { id: string; side: 1 | -1; poly: V2[]; corner: boolean; wing: boolean; outer: boolean; flat: V2[] };

const T8 = Math.PI / 8;

/** Keeps the part of a polygon where n·p >= c. */
export function clip(poly: V2[], n: V2, c: number): V2[] {
  const out: V2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a[0] * n[0] + a[1] * n[1] - c, db = b[0] * n[0] + b[1] * n[1] - c;
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

const area = (p: V2[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

/** Reflects a point in the line through `o` with unit direction `d`. */
const mirror = (p: V2, o: V2, d: V2): V2 => {
  const x = p[0] - o[0], y = p[1] - o[1], k = 2 * (x * d[0] + y * d[1]);
  return [o[0] + k * d[0] - x, o[1] + k * d[1] - y];
};

export function creases(w: number, h: number) {
  const nose: V2 = [0, h];
  return {
    nose,
    /** corner to centre, 45 degrees from the nose */
    first: [Math.SQRT1_2, -Math.SQRT1_2] as V2,
    /** the slanted edge to centre again, 22.5 degrees */
    second: [Math.sin(T8), -Math.cos(T8)] as V2,
    /** wing line, parallel to the spine */
    wing: w * 0.26,
  };
}

export function faces(w: number, h: number): Face[] {
  const { nose, first, second, wing } = creases(w, h);
  const sheet: V2[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const out: Face[] = [];
  // Outward normals of the two slanted creases.
  const n1: V2 = [-first[1], first[0]], c1 = n1[0] * nose[0] + n1[1] * nose[1];
  const n2: V2 = [-second[1], second[0]], c2 = n2[0] * nose[0] + n2[1] * nose[1];
  const neg = (n: V2): V2 => [-n[0], -n[1]];
  const body = clip(sheet, neg(n1), -c1);
  const cornerFlat = clip(sheet, n1, c1);
  const corner = cornerFlat.map((p) => mirror(p, nose, first));
  for (const [poly, isCorner] of [[body, false], [corner, true]] as const) {
    for (const outer of [false, true]) {
      const half = outer ? clip(poly, n2, c2) : clip(poly, neg(n2), -c2);
      // where this piece lies once the second fold is made
      const laid = outer ? half.map((p) => mirror(p, nose, second)) : half;
      for (const isWing of [false, true]) {
        const cut = isWing ? clip(laid, [1, 0], wing) : clip(laid, [-1, 0], -wing);
        if (cut.length < 3 || area(cut) < 1e-4) continue;
        const beforeSecond = outer ? cut.map((p) => mirror(p, nose, second)) : cut;
        const flat = isCorner ? beforeSecond.map((p) => mirror(p, nose, first)) : beforeSecond;
        for (const side of [1, -1] as const) {
          out.push({ id: `${isCorner ? "c" : "b"}${outer ? "o" : "i"}${isWing ? "w" : "k"}${side}`, side, poly: cut, corner: isCorner, wing: isWing, outer, flat: flat.map(([x, y]) => [x * side, y] as V2) });
        }
      }
    }
  }
  return out;
}

/** Turns p about the line through o along unit d by angle a. */
export function turn(p: V3, o: V3, d: V3, a: number): V3 {
  const x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2];
  const c = Math.cos(a), s = Math.sin(a), k = (x * d[0] + y * d[1] + z * d[2]) * (1 - c);
  return [
    o[0] + x * c + (d[1] * z - d[2] * y) * s + d[0] * k,
    o[1] + y * c + (d[2] * x - d[0] * z) * s + d[1] * k,
    o[2] + z * c + (d[0] * y - d[1] * x) * s + d[2] * k,
  ];
}

/** Four folds, each from 0 (open) to 1 (closed). */
export type Folds = { corners: number; edges: number; spine: number; wings: number };

/** Places a point of the flat sheet (right-hand side, x >= 0) in space. */
export function place(face: Face, flat: V2, folds: Folds, w: number, h: number): V3 {
  const { first, second, wing } = creases(w, h);
  const nose: V3 = [0, h, 0];
  let p: V3 = [Math.abs(flat[0]), flat[1], 0];
  const lift = (n: number, amount: number): V3 => [p[0], p[1], p[2] + n * 0.004 * amount];
  if (face.corner) { p = turn(p, nose, [first[0], first[1], 0], Math.PI * folds.corners); p = lift(1, folds.corners); }
  if (face.outer) { p = turn(p, nose, [second[0], second[1], 0], Math.PI * folds.edges); p = lift(2, folds.edges); }
  if (face.wing) p = turn(p, [wing, 0, 0], [0, 1, 0], -folds.wings * 1.46);
  p = turn(p, [0, 0, 0], [0, 1, 0], folds.spine * 1.46);
  return [p[0] * face.side, p[1], p[2]];
}
