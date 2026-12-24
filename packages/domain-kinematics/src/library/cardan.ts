import { FULL_TURN, type MechanismDef, type P2 } from '../scene';
import { add, cross, deg, rad, scale, unit, type Vec3, X } from '../vec';

const YAW = rad(-24);
const PITCH = rad(20);

/** Projection orthographique d'un repère incliné : la vue plane masquerait le croisillon. */
function project([x, y, z]: Vec3): P2 {
  const depth = x * Math.sin(YAW) + z * Math.cos(YAW);
  return [x * Math.cos(YAW) - z * Math.sin(YAW), y * Math.cos(PITCH) - depth * Math.sin(PITCH)];
}
const angleOf = (v: Vec3): number => {
  const [x, y] = project(v);
  return deg(Math.atan2(y, x));
};

export const cardan: MechanismDef = {
  id: 'cardan',
  name: 'Joint de Cardan',
  summary: 'Transmet une rotation entre deux arbres concourants, avec une vitesse de sortie non constante.',
  aliases: [
    'cardan',
    'joint de cardan',
    'croisillon',
    'arbres concourants',
    'joint universel',
    'transmission angulaire',
  ],
  space: 'spatial',
  params: [
    {
      id: 'b',
      label: 'Angle entre arbres',
      symbol: 'β',
      unit: '°',
      min: 0,
      max: 45,
      step: 1,
      default: 30,
      words: ['angle', 'inclinaison'],
    },
  ],
  note: 'Les quatre axes se coupent en un point. Vue en perspective.',
  expected: { S: 4, L: 4, m: 1, h: 3 },
  driver: () => FULL_TURN("Angle d'entrée", 60),
  check: () => null,
  at({ b = 0 }, q) {
    const beta = rad(b);
    const theta = rad(q);
    const u1 = X;
    const u2: Vec3 = [Math.cos(beta), Math.sin(beta), 0];
    const a: Vec3 = [0, Math.cos(theta), Math.sin(theta)];
    const c = unit(cross(a, u2));
    const arm = 30;
    const depth = 34;
    const length = 120;
    const fork = (axis: Vec3, along: Vec3): P2[] =>
      [
        scale(axis, arm),
        add(scale(axis, arm), along),
        along,
        add(scale(axis, -arm), along),
        scale(axis, -arm),
      ].map(project);
    const in1 = scale(u1, -depth);
    const out1 = scale(u2, depth);
    const bearing1 = scale(u1, -length * 0.72);
    const bearing2 = scale(u2, length * 0.72);
    // Angle de sortie mesuré dans le repère de l'arbre 2.
    const ref: Vec3 = [0, 0, -1];
    const lateral = cross(u2, ref);
    const out = Math.atan2(c[0] * lateral[0] + c[1] * lateral[1] + c[2] * lateral[2], -c[2]);
    const speed = Math.cos(beta) / (1 - (Math.sin(beta) * Math.cos(theta)) ** 2);
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'entree', name: "Arbre d'entrée" },
        { id: 'croisillon', name: 'Croisillon' },
        { id: 'sortie', name: 'Arbre de sortie' },
      ],
      joints: [
        { id: 'A', type: 'pivot', bodies: ['bati', 'entree'], point: bearing1, axis: u1 },
        { id: 'B', type: 'pivot', bodies: ['entree', 'croisillon'], point: [0, 0, 0], axis: a },
        { id: 'C', type: 'pivot', bodies: ['croisillon', 'sortie'], point: [0, 0, 0], axis: c },
        { id: 'D', type: 'pivot', bodies: ['sortie', 'bati'], point: bearing2, axis: u2 },
      ],
      scene: [
        { kind: 'bar', body: 'croisillon', points: [scale(a, -arm), scale(a, arm)].map(project) },
        { kind: 'bar', body: 'croisillon', points: [scale(c, -arm), scale(c, arm)].map(project) },
        { kind: 'bar', body: 'entree', points: [project(scale(u1, -length)), project(in1)] },
        { kind: 'bar', body: 'entree', points: fork(a, in1) },
        { kind: 'bar', body: 'sortie', points: [project(scale(u2, length)), project(out1)] },
        { kind: 'bar', body: 'sortie', points: fork(c, out1) },
        { kind: 'shaft', joint: 'A', at: project(bearing1), angle: angleOf(u1), ground: true },
        { kind: 'shaft', joint: 'D', at: project(bearing2), angle: angleOf(u2), ground: true },
        { kind: 'contact', joint: 'B', at: project(scale(a, arm)), angle: angleOf(a) },
        { kind: 'contact', joint: 'C', at: project(scale(c, arm)), angle: angleOf(c) },
      ],
      outputs: [
        { label: 'Angle de sortie', value: ((deg(out) % 360) + 360) % 360, unit: '°' },
        { label: 'Rapport de vitesse instantané', value: speed, unit: '' },
      ],
    };
  },
};
