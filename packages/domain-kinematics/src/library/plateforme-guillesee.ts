import { flat, type MechanismDef, mm } from '../scene';
import { p2, X } from '../vec';

const GUIDE_X = 120;

/** Plateau guidé par deux glissières parallèles : un exemple de redondance cinématique. */
export const plateformeGuillesee: MechanismDef = {
  id: 'plateforme-double-glissiere',
  name: 'Plateforme à double glissière',
  summary: 'Plateforme guidée par deux glissières parallèles : mobilité utile et redondance calculée.',
  aliases: [
    'plateforme-guillesee',
    'plateforme guillesee',
    'plateforme a double glissiere',
    'double glissiere',
    'deux glissieres parallel',
    'table coulissante',
  ],
  space: 'plan',
  params: [
    mm('e', 'Entraxe des glissières', 'e', [20, 100, 60], ['entraxe', 'glissieres']),
    mm('c', 'Course du plateau', 'c', [20, 120, 80], ['course', 'plateau']),
  ],
  expected: { S: 2, L: 2, m: 1, h: 2 },
  driver: ({ c = 0 }) => ({
    symbol: 'x',
    label: 'Course du plateau',
    unit: 'mm',
    min: 0,
    max: c,
    periodic: false,
    speed: 25,
  }),
  check: ({ c = 0, e = 0 }) =>
    c <= 0 || e <= 0 ? 'La course et l’entraxe des glissières doivent être strictement positifs.' : null,
  at({ e = 0 }, q) {
    const center = p2(GUIDE_X + q, 0);
    const first = p2(GUIDE_X, -e / 2);
    const second = p2(GUIDE_X, e / 2);
    const outline = [
      [center[0] - 9, center[1] - e / 2 - 10],
      [center[0] + 9, center[1] - e / 2 - 10],
      [center[0] + 9, center[1] + e / 2 + 10],
      [center[0] - 9, center[1] + e / 2 + 10],
    ] as const;
    return {
      bodies: [
        { id: 'bati', name: 'Bâti', ground: true },
        { id: 'plateau', name: 'Plateforme' },
      ],
      joints: [
        { id: 'J1', type: 'glissiere', bodies: ['plateau', 'bati'], point: first, axis: X },
        { id: 'J2', type: 'glissiere', bodies: ['plateau', 'bati'], point: second, axis: X },
      ],
      scene: [
        {
          kind: 'outline',
          body: 'plateau',
          points: outline.map(([x, y]) => [x, y] as const),
          closed: true,
        },
        { kind: 'slider', joint: 'J1', at: flat(first), angle: 0, ground: true },
        { kind: 'slider', joint: 'J2', at: flat(second), angle: 0, ground: true },
      ],
      outputs: [
        { label: 'Position du plateau', value: center[0], unit: 'mm' },
        { label: 'Course du plateau', value: q, unit: 'mm' },
        { label: 'Entraxe des glissières', value: e, unit: 'mm' },
      ],
    };
  },
};
