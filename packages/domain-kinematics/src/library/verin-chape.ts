import { flat, type MechanismDef, mm } from '../scene';
import { circleIntersection, deg, lerp, p2, polar, sub, unit, Z } from '../vec';

const O = p2(0, 0);

export const verinChape: MechanismDef = {
  id: 'verin-chape',
  name: 'Vérin sur chape',
  summary: 'Vérin oscillant qui fait pivoter un levier : benne, pelle, trappe.',
  aliases: [
    'verin',
    'verin-chape',
    'verin chape',
    'verin oscillant',
    'benne',
    'levier hydraulique',
    'pelle hydraulique',
    'trappe',
  ],
  space: 'plan',
  params: [
    mm('d', 'Entraxe des chapes', 'd', [100, 260, 160], ['entraxe', 'chape']),
    mm('a', 'Longueur du levier', 'a', [40, 140, 70], ['levier']),
    mm('l0', 'Longueur vérin rentré', 'l₀', [80, 220, 112], ['longueur rentree', 'verin rentre']),
    mm('c', 'Course du vérin', 'c', [20, 120, 70], ['course']),
  ],
  expected: { S: 4, L: 4, m: 1, h: 0 },
  driver: ({ c = 0 }) => ({
    symbol: 'x',
    label: 'Sortie de tige',
    unit: 'mm',
    min: 0,
    max: c,
    periodic: false,
    speed: 32,
  }),
  check({ d = 0, a = 0, l0 = 0, c = 0 }) {
    if (l0 <= Math.abs(d - a))
      return `Vérin rentré trop court : il faut plus de ${Math.abs(d - a)} mm pour atteindre le levier.`;
    if (l0 + c >= d + a) return `Vérin sorti trop long : il faut moins de ${d + a} mm pour rester fermé.`;
    return null;
  },
  at({ d = 0, a = 0, l0 = 0 }, q) {
    const D = p2(d, 0);
    const length = l0 + q;
    const B = circleIntersection(O, length, D, a, 1) ?? lerp(O, D, length / (length + a));
    const u = unit(sub(B, O));
    const angle = Math.atan2(u[1], u[0]);
    const nose = polar(l0 * 0.62, angle);
    const tip = lerp(D, B, 1.45);
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'corps', name: 'Corps du vérin' },
        { id: 'tige', name: 'Tige' },
        { id: 'levier', name: 'Levier' },
      ],
      joints: [
        { id: 'O', type: 'pivot', bodies: ['bati', 'corps'], point: O, axis: Z },
        { id: 'C', type: 'pivot-glissant', bodies: ['corps', 'tige'], point: nose, axis: u },
        { id: 'B', type: 'pivot', bodies: ['tige', 'levier'], point: B, axis: Z },
        { id: 'D', type: 'pivot', bodies: ['levier', 'bati'], point: D, axis: Z },
      ],
      scene: [
        { kind: 'bar', body: 'tige', points: [flat(polar(l0 * 0.4, angle)), flat(B)] },
        { kind: 'bar', body: 'corps', points: [flat(O), flat(polar(l0 * 0.32, angle))] },
        { kind: 'slider', joint: 'C', at: flat(nose), angle: deg(angle) },
        { kind: 'bar', body: 'levier', points: [flat(D), flat(tip)] },
        { kind: 'pivot', joint: 'O', at: flat(O), ground: -90 },
        { kind: 'pivot', joint: 'D', at: flat(D), ground: -90 },
        { kind: 'pivot', joint: 'B', at: flat(B) },
      ],
      outputs: [
        { label: 'Angle du levier', value: deg(Math.atan2(B[1], B[0] - d)), unit: '°' },
        { label: 'Longueur du vérin', value: length, unit: 'mm' },
        { label: 'Angle du vérin', value: deg(angle), unit: '°' },
      ],
    };
  },
};
