import { FULL_TURN, flat, type MechanismDef, mm } from '../scene';
import { norm, p2, polar, rad, Z } from '../vec';

const O = p2(0, 0);

export const bras2R: MechanismDef = {
  id: 'bras-2r',
  name: 'Bras robot 2R',
  summary: 'Chaîne ouverte à deux pivots parallèles : deux mobilités indépendantes.',
  aliases: [
    'bras 2r',
    'bras robot',
    'bras manipulateur',
    'robot plan',
    'deux pivots',
    '2 pivots',
    'robot 2 axes',
    'bras articule',
  ],
  space: 'plan',
  params: [
    mm('l1', 'Longueur du bras', 'l₁', [40, 200, 110], ['bras']),
    mm('l2', "Longueur de l'avant-bras", 'l₂', [30, 200, 85], ['avant-bras', 'avant bras']),
    {
      id: 't2',
      label: 'Angle du coude',
      symbol: 'θ₂',
      unit: '°',
      min: -150,
      max: 150,
      step: 1,
      default: 55,
      words: ['coude'],
    },
  ],
  expected: { S: 3, L: 2, m: 2, h: 0 },
  driver: () => ({ ...FULL_TURN("Angle d'épaule", 40), symbol: 'θ₁' }),
  check: () => null,
  at({ l1 = 0, l2 = 0, t2 = 0 }, q) {
    const A = polar(l1, rad(q));
    const angle = rad(q + t2);
    const P = polar(l2, angle, A);
    const finger = (s: number) => {
      const base = polar(9, angle + (s * Math.PI) / 2, P);
      return [flat(P), flat(base), flat(polar(13, angle, base))];
    };
    const reach = norm(P);
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'bras', name: 'Bras' },
        { id: 'avant-bras', name: 'Avant-bras' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'bras'], point: O, axis: Z },
        { id: 'A', type: 'pivot', bodies: ['bras', 'avant-bras'], point: A, axis: Z },
      ],
      scene: [
        {
          kind: 'trace',
          points: Array.from({ length: 60 }, (_, i) => flat(polar(reach, rad(i * 6)))),
          closed: true,
        },
        { kind: 'bar', body: 'bras', points: [flat(O), flat(A)] },
        { kind: 'bar', body: 'avant-bras', points: [flat(A), flat(P)] },
        { kind: 'bar', body: 'avant-bras', points: finger(1) },
        { kind: 'bar', body: 'avant-bras', points: finger(-1) },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
        { kind: 'pivot', joint: 'A', at: flat(A) },
      ],
      outputs: [
        { label: "Abscisse de l'effecteur", value: P[0], unit: 'mm' },
        { label: "Ordonnée de l'effecteur", value: P[1], unit: 'mm' },
        { label: 'Portée', value: reach, unit: 'mm' },
      ],
    };
  },
};
