import { FULL_TURN, flat, type MechanismDef, mm, type P2 } from '../scene';
import { add, circleIntersection, p2, polar, rad, scale, sub, Z } from '../vec';

const O = p2(0, 0);

export const pantographe: MechanismDef = {
  id: 'pantographe',
  name: 'Pantographe',
  summary: 'Parallélogramme articulé qui recopie un tracé à une échelle fixe.',
  aliases: ['pantographe', 'parallelogramme', 'recopie de trace', 'agrandir un dessin', 'homothetie'],
  space: 'plan',
  params: [
    mm('a', 'Petit bras', 'a', [40, 110, 70], ['petit bras']),
    mm('b', 'Bras parallèle', 'b', [40, 110, 70], ['bras parallele']),
    {
      id: 'k',
      label: "Rapport d'agrandissement",
      symbol: 'k',
      unit: '',
      min: 1.4,
      max: 3,
      step: 0.1,
      default: 2,
      words: ['rapport', 'echelle', 'agrandissement'],
    },
  ],
  note: "Deux mobilités : la pointe suit n'importe quelle courbe. L'animation lui fait tracer un cercle.",
  expected: { S: 5, L: 5, m: 2, h: 0 },
  driver: () => ({ ...FULL_TURN('Position sur le tracé', 60), symbol: 's' }),
  check: ({ a = 0, b = 0 }) =>
    Math.abs(a - b) > 0.5 * (a + b) ? 'Les deux bras sont trop différents pour atteindre le tracé.' : null,
  at({ a = 0, b = 0, k = 1 }, q) {
    const reach = a + b;
    const center = polar(0.72 * reach, rad(38));
    const radius = 0.13 * reach;
    const P = polar(radius, rad(q), center);
    const A = circleIntersection(O, a, P, b, 1) ?? scale(P, a / reach);
    const B = scale(A, k);
    const C = add(B, sub(P, A));
    const T = scale(P, k);
    const circle = (s: number): P2[] =>
      Array.from({ length: 48 }, (_, i) => flat(scale(polar(radius, rad(i * 7.5), center), s)));
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'bras', name: 'Bras principal' },
        { id: 'traceur', name: 'Bras traceur' },
        { id: 'parallele', name: 'Barre parallèle' },
        { id: 'liaison', name: 'Barre de liaison' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'bras'], point: O, axis: Z },
        { id: 'A', type: 'pivot', bodies: ['bras', 'parallele'], point: A, axis: Z },
        { id: 'B', type: 'pivot', bodies: ['bras', 'traceur'], point: B, axis: Z },
        { id: 'P', type: 'pivot', bodies: ['parallele', 'liaison'], point: P, axis: Z },
        { id: 'C', type: 'pivot', bodies: ['liaison', 'traceur'], point: C, axis: Z },
      ],
      scene: [
        { kind: 'trace', points: circle(1), closed: true },
        { kind: 'trace', points: circle(k), closed: true },
        { kind: 'bar', body: 'bras', points: [flat(O), flat(B)] },
        { kind: 'bar', body: 'traceur', points: [flat(B), flat(T)] },
        { kind: 'bar', body: 'parallele', points: [flat(A), flat(P)] },
        { kind: 'bar', body: 'liaison', points: [flat(P), flat(C)] },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
        { kind: 'pivot', joint: 'A', at: flat(A) },
        { kind: 'pivot', joint: 'B', at: flat(B) },
        { kind: 'pivot', joint: 'P', at: flat(P) },
        { kind: 'pivot', joint: 'C', at: flat(C) },
      ],
      outputs: [
        { label: 'Rayon suivi', value: radius, unit: 'mm' },
        { label: 'Rayon tracé', value: radius * k, unit: 'mm' },
      ],
    };
  },
};
