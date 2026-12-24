import { type MechanismDef, mm } from '../scene';
import { p2, rad, X } from '../vec';

export const etau: MechanismDef = {
  id: 'etau',
  name: 'Étau',
  summary: 'Système vis-écrou : la rotation de la vis serre le mors mobile.',
  aliases: ['etau', 'vis-ecrou', 'vis ecrou', 'mors', 'serrage par vis', 'vis a billes'],
  space: 'spatial',
  params: [
    mm('p', 'Pas de la vis', 'p', [2, 12, 5], ['pas'], 0.5),
    mm('c', 'Ouverture des mors', 'c', [30, 110, 70], ['ouverture', 'course']),
  ],
  note: 'Montage à trois liaisons coaxiales : très hyperstatique si on ne libère rien.',
  expected: { S: 3, L: 3, m: 1, h: 4 },
  driver: ({ p = 1, c = 0 }) => ({
    symbol: 'θ',
    label: 'Rotation de la vis',
    unit: '°',
    min: 0,
    max: Math.floor(((c - 10) / p) * 360),
    periodic: false,
    speed: (24 / p) * 360,
  }),
  check: () => null,
  at({ p = 1, c = 0 }, q) {
    const travel = (p * q) / 360;
    const jaw = 40 + c - travel;
    const axisY = 34;
    const end = 40 + c + 96;
    const handle = 24 * Math.cos(rad(q));
    return {
      bodies: [
        { id: 'bati', name: 'Mors fixe (bâti)', ground: true },
        { id: 'vis', name: 'Vis' },
        { id: 'mors', name: 'Mors mobile' },
      ],
      joints: [
        { id: 'A', type: 'pivot', bodies: ['bati', 'vis'], point: p2(end - 28, axisY), axis: X },
        {
          id: 'B',
          type: 'helicoidale',
          bodies: ['vis', 'mors'],
          point: p2(jaw + 26, axisY),
          axis: X,
          pitch: p,
        },
        { id: 'C', type: 'glissiere', bodies: ['mors', 'bati'], point: p2(jaw + 26, 0), axis: X },
      ],
      scene: [
        {
          kind: 'bar',
          body: 'bati',
          points: [
            [36, 78],
            [36, 0],
            [end - 28, 0],
            [end - 28, axisY - 13],
          ],
        },
        {
          kind: 'bar',
          body: 'mors',
          points: [
            [jaw, 78],
            [jaw, axisY + 24],
            [jaw + 26, axisY + 24],
            [jaw + 26, 13],
          ],
        },
        {
          kind: 'bar',
          body: 'vis',
          points: [
            [jaw + 4, axisY],
            [end + 14, axisY],
          ],
        },
        {
          kind: 'bar',
          body: 'vis',
          points: [
            [end + 14, axisY - handle],
            [end + 14, axisY + handle],
          ],
        },
        { kind: 'slider', joint: 'C', at: [jaw + 26, 0], angle: 0 },
        { kind: 'screw', joint: 'B', at: [jaw + 26, axisY], angle: 0 },
        { kind: 'shaft', joint: 'A', at: [end - 28, axisY], angle: 0, ground: true },
      ],
      outputs: [
        { label: 'Ouverture restante', value: jaw - 40, unit: 'mm' },
        { label: 'Tours de vis', value: q / 360, unit: 'tr' },
      ],
    };
  },
};
