import { FULL_TURN, flat, type MechanismDef, mm } from '../scene';
import { deg, p2, polar, rad, X, Z } from '../vec';

const O = p2(0, 0);

export const bielleManivelle: MechanismDef = {
  id: 'bielle-manivelle',
  name: 'Bielle-manivelle',
  summary: 'Transforme une rotation continue en translation alternative.',
  aliases: [
    'bielle-manivelle',
    'bielle manivelle',
    'manivelle bielle',
    'piston',
    'moteur thermique',
    'compresseur',
  ],
  space: 'plan',
  params: [
    mm('r', 'Rayon de manivelle', 'r', [10, 80, 40], ['manivelle', 'vilebrequin']),
    mm('l', 'Longueur de bielle', 'l', [60, 260, 120], ['bielle']),
    mm('e', 'Désaxage', 'e', [-30, 30, 0], ['desaxage', 'excentration']),
  ],
  expected: { S: 4, L: 4, m: 1, h: 0 },
  driver: () => FULL_TURN('Angle de manivelle'),
  check: ({ r = 0, l = 0, e = 0 }) =>
    l <= r + Math.abs(e)
      ? `La bielle (${l} mm) doit être plus longue que manivelle + désaxage (${r + Math.abs(e)} mm) pour que la manivelle fasse un tour complet.`
      : null,
  at({ r = 0, l = 0, e = 0 }, q) {
    const A = polar(r, rad(q));
    const reach = Math.sqrt(Math.max(0, l * l - (A[1] - e) ** 2));
    const B = p2(A[0] + reach, e);
    // Le guide est décalé au-delà de la course : la glissière ne recouvre jamais le pivot B.
    const guide = r + l + 46;
    const top = Math.sqrt((l + r) ** 2 - e * e);
    const bottom = Math.sqrt((l - r) ** 2 - e * e);
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'manivelle', name: 'Manivelle' },
        { id: 'bielle', name: 'Bielle' },
        { id: 'piston', name: 'Piston' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'manivelle'], point: O, axis: Z },
        { id: 'A', type: 'pivot', bodies: ['manivelle', 'bielle'], point: A, axis: Z },
        { id: 'B', type: 'pivot', bodies: ['bielle', 'piston'], point: B, axis: Z },
        { id: 'C', type: 'glissiere', bodies: ['piston', 'bati'], point: p2(guide, e), axis: X },
      ],
      scene: [
        {
          kind: 'trace',
          points: Array.from({ length: 48 }, (_, i) => flat(polar(r, rad(i * 7.5)))),
          closed: true,
        },
        { kind: 'bar', body: 'manivelle', points: [flat(O), flat(A)] },
        { kind: 'bar', body: 'bielle', points: [flat(A), flat(B)] },
        { kind: 'bar', body: 'piston', points: [flat(B), [B[0] + 2 * r + 84, e]] },
        { kind: 'slider', joint: 'C', at: [guide, e], angle: 0, ground: true },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
        { kind: 'pivot', joint: 'A', at: flat(A) },
        { kind: 'pivot', joint: 'B', at: flat(B) },
      ],
      outputs: [
        { label: 'Position du piston', value: B[0], unit: 'mm' },
        { label: 'Course', value: top - bottom, unit: 'mm' },
        { label: 'Obliquité de la bielle', value: deg(Math.atan2(e - A[1], reach)), unit: '°' },
      ],
    };
  },
};
