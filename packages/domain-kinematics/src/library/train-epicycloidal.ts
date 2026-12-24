import type { Joint } from '../joints';
import type { Body } from '../mobility';
import { FULL_TURN, flat, type MechanismDef, type ParamDef, type SceneElement } from '../scene';
import { deg, p2, polar, rad, Z } from '../vec';

const O = p2(0, 0);
const PRESSURE_ANGLE = rad(20);
const integer = (
  id: string,
  label: string,
  symbol: string,
  range: [number, number, number],
  words: string[],
): ParamDef => ({
  id,
  label,
  symbol,
  unit: '',
  min: range[0],
  max: range[1],
  default: range[2],
  step: 1,
  words,
});

export const trainEpicycloidal: MechanismDef = {
  id: 'train-epicycloidal',
  name: 'Train épicycloïdal',
  summary: 'Réducteur planétaire à couronne fixe : entrée au planétaire, sortie au porte-satellite.',
  aliases: [
    'train epicycloidal',
    'epicycloidal',
    'planetaire',
    'reducteur planetaire',
    'satellite',
    'porte-satellite',
    'engrenage planetaire',
  ],
  space: 'plan',
  params: [
    integer('zs', 'Dents du planétaire', 'Z₁', [12, 40, 20], ['dents du planetaire', 'planetaire']),
    integer('zp', 'Dents du satellite', 'Z₂', [10, 30, 16], ['dents du satellite', 'dents satellite']),
    integer('n', 'Nombre de satellites', 'n', [1, 4, 1], ['satellites', 'nombre de satellites']),
  ],
  note: "Chaque engrènement est une linéaire rectiligne de normale inclinée à 20°. Ajoutez des satellites : l'hyperstatisme augmente, la mobilité non.",
  expected: { S: 4, L: 5, m: 1, h: 0 },
  driver: () => FULL_TURN('Angle du planétaire', 90),
  check: () => null,
  at({ zs = 0, zp = 0, n = 1 }, q) {
    const module = 200 / (zs + 2 * zp);
    const Rs = (module * zs) / 2;
    const Rp = (module * zp) / 2;
    const zr = zs + 2 * zp;
    const Rr = (module * zr) / 2;
    const carrier = (q * zs) / (zs + zr);
    const planet = carrier - ((q - carrier) * zs) / zp;

    const bodies: Body[] = [
      { id: 'bati', name: 'Couronne (bâti)', ground: true },
      { id: 'planetaire', name: 'Planétaire' },
      { id: 'porte', name: 'Porte-satellite' },
    ];
    const joints: Joint[] = [
      { id: 'O₁', type: 'pivot', bodies: ['bati', 'planetaire'], point: O, axis: Z },
      { id: 'O₂', type: 'pivot', bodies: ['bati', 'porte'], point: O, axis: Z },
    ];
    const scene: SceneElement[] = [
      { kind: 'disc', body: 'bati', center: flat(O), radius: Rr, angle: 0, teeth: zr },
      { kind: 'disc', body: 'planetaire', center: flat(O), radius: Rs, angle: q, teeth: zs },
    ];
    const pivots: SceneElement[] = [];
    for (let i = 0; i < n; i++) {
      const s = n === 1 ? '' : String(i + 1);
      const a = rad(carrier + (360 * i) / n);
      const C = polar(Rs + Rp, a);
      const inner = polar(Rs, a);
      const outer = polar(Rr, a);
      bodies.push({ id: `satellite${s}`, name: `Satellite ${s}`.trim() });
      joints.push(
        { id: `C${s}`, type: 'pivot', bodies: ['porte', `satellite${s}`], point: C, axis: Z },
        {
          id: `I${s}`,
          type: 'lineaire-rectiligne',
          name: 'Engrènement',
          bodies: ['planetaire', `satellite${s}`],
          point: inner,
          axis: polar(1, a + Math.PI / 2 - PRESSURE_ANGLE),
          line: Z,
        },
        {
          id: `J${s}`,
          type: 'lineaire-rectiligne',
          name: 'Engrènement',
          bodies: [`satellite${s}`, 'bati'],
          point: outer,
          axis: polar(1, a + Math.PI / 2 + PRESSURE_ANGLE),
          line: Z,
        },
      );
      scene.push(
        { kind: 'disc', body: `satellite${s}`, center: flat(C), radius: Rp, angle: planet, teeth: zp },
        { kind: 'bar', body: 'porte', points: [flat(O), flat(C)] },
      );
      pivots.push(
        { kind: 'contact', joint: `I${s}`, at: flat(inner), angle: deg(a) },
        { kind: 'contact', joint: `J${s}`, at: flat(outer), angle: deg(a) },
        { kind: 'pivot', joint: `C${s}`, at: flat(C) },
      );
    }
    return {
      bodies,
      joints,
      scene: [...scene, ...pivots, { kind: 'pivot', joint: 'O₁', at: flat(O) }],
      outputs: [
        { label: 'Rapport de réduction', value: zs / (zs + zr), unit: '' },
        { label: 'Dents de la couronne', value: zr, unit: '' },
        { label: 'Angle du porte-satellite', value: carrier % 360, unit: '°' },
      ],
    };
  },
};
