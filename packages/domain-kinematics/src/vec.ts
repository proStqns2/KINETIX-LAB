export type Vec3 = readonly [number, number, number];

export const X: Vec3 = [1, 0, 0];
export const Y: Vec3 = [0, 1, 0];
export const Z: Vec3 = [0, 0, 1];

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export function unit(a: Vec3): Vec3 {
  const n = norm(a);
  if (n < 1e-12) throw new Error('Vecteur nul : direction indéfinie.');
  return scale(a, 1 / n);
}
/** Deux vecteurs unitaires complétant `u` en base orthonormée directe. */
export function orthoBasis(u: Vec3): [Vec3, Vec3] {
  const seed: Vec3 = Math.abs(u[0]) < 0.8 ? X : Y;
  const a = unit(cross(u, seed));
  return [a, cross(u, a)];
}
export const p2 = (x: number, y: number): Vec3 => [x, y, 0];
export const polar = (r: number, a: number, c: Vec3 = [0, 0, 0]): Vec3 => [
  c[0] + r * Math.cos(a),
  c[1] + r * Math.sin(a),
  c[2],
];
export const rad = (deg: number): number => (deg * Math.PI) / 180;
export const deg = (r: number): number => (r * 180) / Math.PI;
export const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => add(a, scale(sub(b, a), t));

/** Intersection de deux cercles ; `side` choisit la solution. `null` si la boucle ne se ferme pas. */
export function circleIntersection(c0: Vec3, r0: number, c1: Vec3, r1: number, side: 1 | -1): Vec3 | null {
  const d = norm(sub(c1, c0));
  if (d < 1e-9 || d > r0 + r1 || d < Math.abs(r0 - r1)) return null;
  const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r0 * r0 - a * a));
  const u = scale(sub(c1, c0), 1 / d);
  const m = add(c0, scale(u, a));
  return [m[0] - side * h * u[1], m[1] + side * h * u[0], 0];
}
