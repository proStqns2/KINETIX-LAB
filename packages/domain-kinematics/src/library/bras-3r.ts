import { FULL_TURN, flat, type MechanismDef, mm } from '../scene';
import { deg, norm, p2, polar, rad, Z } from '../vec';

const O = p2(0, 0);

/** Chaîne ouverte plane à trois pivots parallèles, sans boucle de fermeture. */
export const bras3R: MechanismDef = {
  id: 'bras-3r',
  name: 'Bras robot 3R',
  summary: 'Chaîne ouverte à trois pivots parallèles : trois mobilités indépendantes.',
  aliases: [
    'bras 3r',
    'bras robot 3r',
    'robot 3 axes',
    'trois pivots',
    'bras articule a trois pivots',
    'manipulateur 3r',
  ],
  space: 'plan',
  params: [
    mm('l1', 'Longueur du bras', 'l₁', [40, 200, 110], ['bras']),
    mm('l2', "Longueur de l'avant-bras", 'l₂', [30, 180, 85], ['avant-bras', 'avant bras']),
    mm('l3', "Longueur de l'effecteur", 'l₃', [20, 120, 55], ['effecteur', 'pince']),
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
    {
      id: 't3',
      label: 'Angle de l’effecteur',
      symbol: 'θ₃',
      unit: '°',
      min: -150,
      max: 150,
      step: 1,
      default: -35,
      words: ['poignet', 'effecteur'],
    },
  ],
  expected: { S: 4, L: 3, m: 3, h: 0 },
  driver: () => ({ ...FULL_TURN("Angle d'épaule", 40), symbol: 'θ₁' }),
  check: () => null,
  at({ l1 = 0, l2 = 0, l3 = 0, t2 = 0, t3 = 0 }, q) {
    const A = polar(l1, rad(q));
    const angle2 = rad(q + t2);
    const B = polar(l2, angle2, A);
    const angle3 = angle2 + rad(t3);
    const P = polar(l3, angle3, B);
    const reach = norm(P);
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'bras', name: 'Bras' },
        { id: 'avant-bras', name: 'Avant-bras' },
        { id: 'effecteur', name: 'Effecteur' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'bras'], point: O, axis: Z },
        { id: 'A', type: 'pivot', bodies: ['bras', 'avant-bras'], point: A, axis: Z },
        { id: 'B', type: 'pivot', bodies: ['avant-bras', 'effecteur'], point: B, axis: Z },
      ],
      scene: [
        {
          kind: 'trace',
          points: Array.from({ length: 60 }, (_, i) => flat(polar(reach, rad(i * 6)))),
          closed: true,
        },
        { kind: 'bar', body: 'bras', points: [flat(O), flat(A)] },
        { kind: 'bar', body: 'avant-bras', points: [flat(A), flat(B)] },
        { kind: 'bar', body: 'effecteur', points: [flat(B), flat(P)] },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
        { kind: 'pivot', joint: 'A', at: flat(A) },
        { kind: 'pivot', joint: 'B', at: flat(B) },
      ],
      outputs: [
        { label: "Abscisse de l'effecteur", value: P[0], unit: 'mm' },
        { label: "Ordonnée de l'effecteur", value: P[1], unit: 'mm' },
        { label: 'Portée', value: reach, unit: 'mm' },
        { label: 'Orientation de l’effecteur', value: deg(angle3), unit: '°' },
      ],
    };
  },
};
