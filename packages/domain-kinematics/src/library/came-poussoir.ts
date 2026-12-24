import { FULL_TURN, flat, type MechanismDef, mm } from '../scene';
import { deg, p2, polar, rad, sub, unit, Y, Z } from '../vec';

const O = p2(0, 0);

export const camePoussoir: MechanismDef = {
  id: 'came-poussoir',
  name: 'Came et poussoir',
  summary: 'Une came excentrique lève un poussoir : distribution, pompe à piston.',
  aliases: [
    'came',
    'came-poussoir',
    'came poussoir',
    'poussoir',
    'arbre a cames',
    'excentrique',
    'soupape',
    'distribution',
  ],
  space: 'plan',
  params: [
    mm('R', 'Rayon de came', 'R', [20, 80, 48], ['rayon de came', 'came']),
    mm('e', 'Excentricité', 'e', [4, 40, 20], ['excentricite', 'excentration']),
  ],
  note: 'Le contact came/poussoir est supposé maintenu (ressort non représenté).',
  expected: { S: 3, L: 3, m: 1, h: 0 },
  driver: () => FULL_TURN('Angle de came', 80),
  check: ({ R = 0, e = 0 }) =>
    e >= R ? `L'excentricité (${e} mm) doit rester inférieure au rayon de came (${R} mm).` : null,
  at({ R = 0, e = 0 }, q) {
    const D = polar(e, rad(q));
    const K = p2(0, D[1] + Math.sqrt(Math.max(0, R * R - D[0] * D[0])));
    const normal = unit(sub(K, D));
    const guide = R + e + 40;
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'came', name: 'Came' },
        { id: 'poussoir', name: 'Poussoir' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'came'], point: O, axis: Z },
        { id: 'K', type: 'ponctuelle', bodies: ['came', 'poussoir'], point: K, axis: normal },
        { id: 'C', type: 'glissiere', bodies: ['poussoir', 'bati'], point: p2(0, guide), axis: Y },
      ],
      scene: [
        { kind: 'disc', body: 'came', center: flat(D), radius: R, angle: q },
        { kind: 'bar', body: 'came', points: [flat(O), flat(D)] },
        { kind: 'bar', body: 'poussoir', points: [flat(K), [0, K[1] + 2 * e + 72]] },
        { kind: 'slider', joint: 'C', at: [0, guide], angle: 90, ground: true },
        { kind: 'contact', joint: 'K', at: flat(K), angle: deg(Math.atan2(normal[1], normal[0])) },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
      ],
      outputs: [
        { label: 'Levée', value: K[1] - (R - e), unit: 'mm' },
        { label: 'Levée maximale', value: 2 * e, unit: 'mm' },
        { label: 'Angle de pression', value: Math.abs(deg(Math.atan2(normal[0], normal[1]))), unit: '°' },
      ],
    };
  },
};
