import type { MechanismState, P2, SceneElement } from '@kinetix/domain-kinematics';
import { type Box, overlapArea, symbolBox, type View } from './layout';

export interface LabelSpec {
  joint: string;
  text: string;
}
/** Pour chaque liaison, le décalage en pixels entre symbole et étiquette, pose par pose. */
export type LabelTracks = Record<string, P2[]>;

const FONT = 12;
export const labelSize = (text: string): { w: number; h: number } => ({
  w: text.length * 6.7 + 8,
  h: FONT + 6,
});

export const labelBox = (at: P2, offset: P2, text: string): Box => {
  const { w, h } = labelSize(text);
  return { x: at[0] + offset[0] - w / 2, y: at[1] + offset[1] - h / 2, w, h };
};

/** Les étiquettes ont un contour de 4 px : le placement doit éviter cette zone peinte aussi. */
const paintedLabelBox = (at: P2, offset: P2, text: string): Box => {
  const box = labelBox(at, offset, text);
  return { x: box.x - 4, y: box.y - 4, w: box.w + 8, h: box.h + 8 };
};

/** Décalage à la fraction `t` (0 à 1) du mouvement, interpolé entre deux poses. */
export function offsetAt(track: P2[], t: number): P2 {
  const position = Math.min(1, Math.max(0, t)) * (track.length - 1);
  const i = Math.floor(position);
  const a = track[i] ?? [0, 0];
  const b = track[i + 1] ?? a;
  const k = position - i;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

interface Pose {
  anchors: Map<string, P2>;
  symbols: Box[];
  /** Segments des barres, sur lesquels il faut éviter d'écrire. */
  bars: [P2, P2][];
}

function analyse(state: MechanismState, view: View): Pose {
  const anchors = new Map<string, P2>();
  const symbols: Box[] = [];
  const bars: [P2, P2][] = [];
  for (const e of state.scene) {
    const box = symbolBox(e, view);
    if (box && 'joint' in e) {
      // Marge : le mouvement continue entre deux poses échantillonnées.
      symbols.push({ x: box.x - 3, y: box.y - 3, w: box.w + 6, h: box.h + 6 });
      anchors.set(e.joint, view.project(e.at));
    }
    if (e.kind === 'bar' || e.kind === 'outline') bars.push(...segments(e, view));
  }
  return { anchors, symbols, bars };
}

function segments(e: Extract<SceneElement, { kind: 'bar' | 'outline' }>, view: View): [P2, P2][] {
  const px = e.points.map(view.project);
  const last = px.at(-1);
  const first = px[0];
  const open = px.slice(1).map((b, i): [P2, P2] => [px[i] as P2, b]);
  return e.closed && first && last ? [...open, [last, first]] : open;
}

/** Longueur du segment [a, b] à l'intérieur de la boîte (découpage de Liang-Barsky). */
export function lengthInside(box: Box, a: P2, b: P2): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  let [t0, t1] = [0, 1];
  const edges = [
    [-dx, a[0] - box.x],
    [dx, box.x + box.w - a[0]],
    [-dy, a[1] - box.y],
    [dy, box.y + box.h - a[1]],
  ] as const;
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return 0;
    } else if (p < 0) t0 = Math.max(t0, q / p);
    else t1 = Math.min(t1, q / p);
  }
  return t1 > t0 ? (t1 - t0) * Math.hypot(dx, dy) : 0;
}

const DIRECTIONS = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8 - Math.PI / 2);
const DISTANCES = [10, 22, 40, 64];

/** Positions candidates autour d'un symbole, et le coût propre à leur éloignement. */
function candidates(text: string): { offset: P2; base: number }[] {
  const { w, h } = labelSize(text);
  return DISTANCES.flatMap((distance) =>
    DIRECTIONS.map((a) => ({
      offset: [Math.cos(a) * (distance + w / 2 + 4), Math.sin(a) * (distance + h / 2 + 4)] as P2,
      base: distance * 0.4,
    })),
  );
}

/**
 * Place chaque étiquette sur toute la durée du mouvement. Le chemin le moins coûteux est cherché
 * par programmation dynamique : il évite barres, symboles et autres étiquettes, et pénalise les
 * grands déplacements d'une pose à la suivante, pour que le texte glisse au lieu de sauter.
 */
export function placeLabels(
  states: MechanismState[],
  view: View,
  labels: LabelSpec[],
  cyclic: boolean,
): LabelTracks {
  const poses = states.map((s) => analyse(s, view));
  const items = labels.map((spec) => {
    const options = candidates(spec.text);
    const costs = poses.map((pose) => options.map((o) => o.base + sceneCost(pose, view, spec, o.offset)));
    return { spec, options, costs };
  });
  const tracks: LabelTracks = {};
  // Le premier passage ne connaît que les étiquettes déjà posées ; le second les connaît toutes.
  for (let round = 0; round < ROUNDS; round++) {
    for (const { spec, options, costs } of items) {
      const others = labels.filter((l) => l.joint !== spec.joint && tracks[l.joint]);
      const total = costs.map((row, i) =>
        row.map(
          (c, k) => c + labelCost(poses[i] as Pose, i, spec, (options[k] as Option).offset, others, tracks),
        ),
      );
      tracks[spec.joint] = cheapestPath(total, options, cyclic).map((k) => (options[k] as Option).offset);
    }
  }
  return tracks;
}

const ROUNDS = 3;
type Option = { offset: P2; base: number };

function sceneCost(pose: Pose, view: View, spec: LabelSpec, offset: P2): number {
  const at = pose.anchors.get(spec.joint);
  if (!at) return 0;
  const box = paintedLabelBox(at, offset, spec.text);
  const halo = { x: box.x - 2, y: box.y - 2, w: box.w + 4, h: box.h + 4 };
  let cost = 0;
  for (const symbol of pose.symbols) cost += overlapArea(box, symbol);
  for (const [a, b] of pose.bars) cost += 3 * lengthInside(halo, a, b);
  if (box.x < 4 || box.y < 4 || box.x + box.w > view.width - 4 || box.y + box.h > view.height - 4)
    cost += 400;
  return cost;
}

function labelCost(
  pose: Pose,
  index: number,
  spec: LabelSpec,
  offset: P2,
  others: LabelSpec[],
  tracks: LabelTracks,
) {
  const at = pose.anchors.get(spec.joint);
  if (!at) return 0;
  const box = paintedLabelBox(at, offset, spec.text);
  const halo = { x: box.x - 5, y: box.y - 5, w: box.w + 10, h: box.h + 10 };
  let cost = 0;
  for (const other of others) {
    const otherAt = pose.anchors.get(other.joint);
    const track = tracks[other.joint];
    if (otherAt && track)
      cost += 8 * overlapArea(halo, paintedLabelBox(otherAt, track[index] as P2, other.text));
  }
  return cost;
}

function cheapestPath(costs: number[][], options: { offset: P2 }[], cyclic: boolean): number[] {
  // Mouvement périodique : deux tours, et on garde le second, qui se referme sur lui-même.
  const laps = cyclic && costs.length > 1 ? [...costs.slice(0, -1), ...costs.slice(0, -1), ...costs] : costs;
  // Au-delà de 20 px entre deux poses, le texte traverserait le symbole : il doit le contourner.
  const moves = options.map((a) =>
    options.map((b) => {
      const squared = (a.offset[0] - b.offset[0]) ** 2 + (a.offset[1] - b.offset[1]) ** 2;
      return (squared > 400 ? 1.5 : 0.03) * squared;
    }),
  );
  let total = [...(laps[0] as number[])];
  const back: number[][] = [];
  for (const step of laps.slice(1)) {
    const from: number[] = [];
    total = step.map((own, k) => {
      let best = 0;
      let lowest = Number.POSITIVE_INFINITY;
      for (let j = 0; j < total.length; j++) {
        const c = (total[j] as number) + ((moves[j] as number[])[k] as number);
        if (c < lowest) {
          lowest = c;
          best = j;
        }
      }
      from[k] = best;
      return own + lowest;
    });
    back.push(from);
  }
  const path = [total.indexOf(Math.min(...total))];
  for (const from of back.reverse()) path.unshift(from[path[0] as number] as number);
  if (laps === costs) return path;
  const lap = costs.length - 1;
  const middle = path.slice(lap, 2 * lap);
  return [...middle, middle[0] as number];
}
