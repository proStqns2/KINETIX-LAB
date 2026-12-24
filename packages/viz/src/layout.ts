import type { MechanismDef, MechanismState, P2, Params, SceneElement } from '@kinetix/domain-kinematics';

export interface Size {
  width: number;
  height: number;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface View extends Size {
  scale: number;
  /** Millimètres → pixels, axe y vers le bas. */
  project(p: P2): P2;
}

/** Demi-dimensions des symboles, en pixels. */
export const SYMBOL = { pivot: 8, sliderW: 25, sliderH: 13, shaftW: 21, shaftH: 11, contact: 11 } as const;

const pointsOf = (e: SceneElement): P2[] => {
  if (e.kind === 'disc') {
    const [x, y] = e.center;
    return [
      [x - e.radius, y - e.radius],
      [x + e.radius, y + e.radius],
    ];
  }
  return 'points' in e ? e.points : [e.at];
};

/** Poses réparties sur le mouvement : cadrage et étiquettes sont choisis pour toutes à la fois. */
export function samplePoses(def: MechanismDef, params: Params, count = 37): MechanismState[] {
  const { min, max } = def.driver(params);
  if (max <= min) return [def.at(params, min)];
  return Array.from({ length: count }, (_, i) => def.at(params, min + ((max - min) * i) / (count - 1)));
}

export function fitView(poses: MechanismState[], size: Size, padding: number): View {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pose of poses)
    for (const e of pose.scene)
      for (const [x, y] of pointsOf(e)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const inner = (n: number) => Math.max(40, n - 2 * padding);
  const scale = Math.min(
    inner(size.width) / Math.max(1, x1 - x0),
    inner(size.height) / Math.max(1, y1 - y0),
    4,
  );
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return {
    ...size,
    scale,
    project: ([x, y]) => [size.width / 2 + (x - cx) * scale, size.height / 2 - (y - cy) * scale],
  };
}

export const overlapArea = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Encombrement d'un symbole de liaison à l'écran. `null` pour ce qui n'est pas un symbole. */
export function symbolBox(e: SceneElement, view: View): Box | null {
  if (!('joint' in e)) return null;
  const [x, y] = view.project(e.at);
  if (e.kind === 'pivot') {
    const r = SYMBOL.pivot + 2;
    return { x: x - r, y: y - r, w: 2 * r, h: e.ground === undefined ? 2 * r : r + 27 };
  }
  if (e.kind === 'contact') return { x: x - SYMBOL.contact, y: y - SYMBOL.contact, w: 22, h: 22 };
  const [hw, hh] = e.kind === 'shaft' ? [SYMBOL.shaftW + 6, SYMBOL.shaftH] : [SYMBOL.sliderW, SYMBOL.sliderH];
  const a = (e.angle * Math.PI) / 180;
  const w = Math.abs(hw * Math.cos(a)) + Math.abs(hh * Math.sin(a));
  const h = Math.abs(hw * Math.sin(a)) + Math.abs(hh * Math.cos(a));
  const extra = 'ground' in e && e.ground ? 10 : 0;
  return { x: x - w - extra, y: y - h - extra, w: 2 * (w + extra), h: 2 * (h + extra) };
}
