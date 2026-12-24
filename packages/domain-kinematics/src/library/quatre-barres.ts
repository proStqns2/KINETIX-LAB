import { type Driver, FULL_TURN, flat, type MechanismDef, mm, type P2, type Params } from '../scene';
import { circleIntersection, deg, lerp, p2, polar, rad, Z } from '../vec';

const O = p2(0, 0);

function driver({ a = 0, b = 0, c = 0, d = 0 }: Params): Driver {
  const base = FULL_TURN("Angle de la barre d'entrée");
  const cosFar = (a * a + d * d - (b + c) ** 2) / (2 * a * d);
  const cosNear = (a * a + d * d - (b - c) ** 2) / (2 * a * d);
  const far = cosFar <= -1 ? 180 : deg(Math.acos(Math.min(1, cosFar)));
  const near = cosNear >= 1 ? 0 : deg(Math.acos(Math.max(-1, cosNear)));
  if (far === 180 && near === 0) return base;
  if (near === 0) return { ...base, min: -far, max: far, periodic: false };
  return { ...base, min: near, max: far === 180 ? 360 - near : far, periodic: false };
}

const pose = ({ a = 0, b = 0, c = 0, d = 0 }: Params, q: number) => {
  const A = polar(a, rad(q));
  const D = p2(d, 0);
  const B = circleIntersection(A, b, D, c, 1) ?? lerp(A, D, b / (b + c));
  return { A, B, D };
};

export const quatreBarres: MechanismDef = {
  id: 'quatre-barres',
  name: 'Quatre barres',
  summary: 'Quadrilatère articulé : la loi de Grashof décide si la manivelle fait le tour.',
  aliases: [
    'quatre barres',
    '4 barres',
    'quadrilatere articule',
    'essuie-glace',
    'essuie glace',
    'balancier',
    'grashof',
  ],
  space: 'plan',
  params: [
    mm('a', "Barre d'entrée", 'a', [20, 120, 40], ['manivelle', 'entree']),
    mm('b', 'Bielle', 'b', [40, 200, 110], ['bielle', 'coupleur']),
    mm('c', 'Balancier', 'c', [30, 180, 80], ['balancier', 'sortie']),
    mm('d', 'Entraxe des pivots fixes', 'd', [40, 200, 100], ['entraxe', 'bati']),
  ],
  expected: { S: 4, L: 4, m: 1, h: 0 },
  driver,
  check({ a = 0, b = 0, c = 0, d = 0 }) {
    const longest = Math.max(a, b, c, d);
    return longest >= a + b + c + d - longest
      ? `Assemblage impossible : la barre de ${longest} mm est plus longue que les trois autres réunies.`
      : null;
  },
  at(p, q) {
    const { A, B, D } = pose(p, q);
    const range = driver(p);
    const samples = 72;
    const curve: P2[] = Array.from({ length: samples + 1 }, (_, i) => {
      const s = pose(p, range.min + ((range.max - range.min) * i) / samples);
      return flat(lerp(s.A, s.B, 0.5));
    });
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'entree', name: "Barre d'entrée" },
        { id: 'bielle', name: 'Bielle' },
        { id: 'balancier', name: 'Balancier' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'entree'], point: O, axis: Z },
        { id: 'A', type: 'pivot', bodies: ['entree', 'bielle'], point: A, axis: Z },
        { id: 'B', type: 'pivot', bodies: ['bielle', 'balancier'], point: B, axis: Z },
        { id: 'D', type: 'pivot', bodies: ['balancier', 'bati'], point: D, axis: Z },
      ],
      scene: [
        { kind: 'trace', points: curve },
        { kind: 'bar', body: 'entree', points: [flat(O), flat(A)] },
        { kind: 'bar', body: 'bielle', points: [flat(A), flat(B)] },
        { kind: 'bar', body: 'balancier', points: [flat(B), flat(D)] },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
        { kind: 'pivot', joint: 'D', at: flat(D), ground: -90 },
        { kind: 'pivot', joint: 'A', at: flat(A) },
        { kind: 'pivot', joint: 'B', at: flat(B) },
      ],
      outputs: [
        { label: 'Angle du balancier', value: deg(Math.atan2(B[1] - D[1], B[0] - D[0])), unit: '°' },
        { label: "Débattement de l'entrée", value: range.max - range.min, unit: '°' },
      ],
    };
  },
};
