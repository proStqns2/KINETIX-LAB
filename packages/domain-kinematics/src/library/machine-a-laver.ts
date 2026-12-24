import { FULL_TURN, flat, type MechanismDef, mm, type P2 } from '../scene';
import { add, cross, p2, polar, rad, scale, sub, unit, type Vec3, Z } from '../vec';

const D = p2(0, 0);

/** Points de tangence du brin de courroie côté `side`. */
function strand(M: Vec3, r1: number, r2: number, a: number, side: 1 | -1): [Vec3, Vec3] {
  const u = unit(sub(D, M));
  const cos = (r1 - r2) / a;
  const n = add(scale(u, cos), scale(cross(Z, u), side * Math.sqrt(1 - cos * cos)));
  return [add(M, scale(n, r1)), add(D, scale(n, r2))];
}

export const machineALaver: MechanismDef = {
  id: 'machine-a-laver',
  name: 'Machine à laver',
  summary: 'Entraînement du tambour par poulies et courroie, dans la cuve.',
  aliases: [
    'machine a laver',
    'lave-linge',
    'lave linge',
    'tambour',
    'poulie courroie',
    'poulies',
    'courroie',
    'essorage',
  ],
  space: 'plan',
  params: [
    mm('r1', 'Rayon de la poulie moteur', 'r₁', [6, 30, 12], ['poulie moteur', 'petite poulie']),
    mm('r2', 'Rayon de la poulie tambour', 'r₂', [40, 90, 70], ['poulie tambour', 'grande poulie']),
    mm('a', 'Entraxe', 'a', [110, 200, 140], ['entraxe']),
  ],
  note: 'La courroie sans glissement est modélisée par son brin tendu : une ponctuelle dont la normale est la direction du brin. La suspension de la cuve est écartée.',
  expected: { S: 3, L: 3, m: 1, h: 0 },
  driver: () => FULL_TURN('Angle du moteur', 260),
  check: () => null,
  at({ r1 = 0, r2 = 0, a = 0 }, q) {
    const M = polar(a, rad(-62));
    const drum = (q * r1) / r2;
    const [P1, P2pt] = strand(M, r1, r2, a, 1);
    const [Q1, Q2] = strand(M, r1, r2, a, -1);
    const holes = r2 * 1.22;
    const ring = (r: number): P2[] => Array.from({ length: 60 }, (_, i) => flat(polar(r, rad(i * 6))));
    return {
      bodies: [
        { id: 'bati', name: 'Cuve (bâti)', ground: true },
        { id: 'moteur', name: 'Rotor et petite poulie' },
        { id: 'tambour', name: 'Tambour et grande poulie' },
      ],
      joints: [
        { id: 'M', type: 'pivot', bodies: ['bati', 'moteur'], point: M, axis: Z },
        {
          id: 'T',
          type: 'ponctuelle',
          name: 'Courroie (brin tendu)',
          bodies: ['moteur', 'tambour'],
          point: scale(add(P1, P2pt), 0.5),
          axis: unit(sub(P2pt, P1)),
        },
        { id: 'D', type: 'pivot', bodies: ['tambour', 'bati'], point: D, axis: Z },
      ],
      scene: [
        { kind: 'outline', body: 'bati', points: ring(holes + 9), closed: true },
        { kind: 'outline', body: 'tambour', points: ring(holes), closed: true },
        { kind: 'trace', points: [flat(P1), flat(P2pt)] },
        { kind: 'trace', points: [flat(Q1), flat(Q2)] },
        { kind: 'disc', body: 'tambour', center: flat(D), radius: r2, angle: drum, teeth: 3 },
        { kind: 'disc', body: 'moteur', center: flat(M), radius: r1, angle: q, teeth: 3 },
        ...[0, 120, 240].map((s) => ({
          kind: 'bar' as const,
          body: 'tambour',
          points: [flat(D), flat(polar(holes, rad(drum + s)))],
        })),
        { kind: 'contact', joint: 'T', at: flat(scale(add(P1, P2pt), 0.5)), angle: 0 },
        { kind: 'pivot', joint: 'D', at: flat(D) },
        { kind: 'pivot', joint: 'M', at: flat(M), ground: -90 },
      ],
      outputs: [
        { label: 'Rapport de réduction', value: r1 / r2, unit: '' },
        { label: 'Tambour pour 10 000 tr/min moteur', value: (10000 * r1) / r2, unit: 'tr/min' },
      ],
    };
  },
};
