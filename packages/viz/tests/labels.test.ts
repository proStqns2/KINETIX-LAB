import { defaultParams, findMechanism, LIBRARY, type MechanismDef } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import {
  fitView,
  jointLabel,
  labelBox,
  offsetAt,
  overlapArea,
  placeLabels,
  samplePoses,
  symbolBox,
  toTikz,
} from '../src/index';

const SIZES = [
  { width: 900, height: 520, mode: 'full' as const },
  { width: 340, height: 300, mode: 'short' as const },
];

function collisions(def: MechanismDef, size: (typeof SIZES)[number]) {
  const params = defaultParams(def);
  const view = fitView(samplePoses(def, params), size, size.mode === 'full' ? 64 : 40);
  const specs = def.at(params, 0).joints.map((j) => ({
    joint: j.id,
    text: size.mode === 'full' ? `${j.id} ${jointLabel(j)}` : j.id,
  }));
  const tracks = placeLabels(samplePoses(def, params), view, specs, def.driver(params).periodic);
  let labels = 0;
  let symbols = 0;
  let jump = 0;
  let previous: Record<string, readonly [number, number]> = {};
  const fine = samplePoses(def, params, 181);
  fine.forEach((pose, k) => {
    const boxes = specs.flatMap((s) => {
      const e = pose.scene.find((x) => 'joint' in x && x.joint === s.joint);
      const track = tracks[s.joint];
      const offset = track && offsetAt(track, k / Math.max(1, fine.length - 1));
      const before = previous[s.joint];
      if (offset && before) jump = Math.max(jump, Math.hypot(offset[0] - before[0], offset[1] - before[1]));
      if (offset) previous = { ...previous, [s.joint]: offset };
      return e && 'at' in e && offset ? [labelBox(view.project(e.at), offset, s.text)] : [];
    });
    const shapes = pose.scene.flatMap((e) => symbolBox(e, view) ?? []);
    boxes.forEach((a, i) => {
      labels = Math.max(labels, ...boxes.slice(i + 1).map((b) => overlapArea(a, b)), 0);
      symbols = Math.max(symbols, ...shapes.map((b) => overlapArea(a, b)), 0);
    });
  });
  return { labels, symbols, jump };
}

describe('étiquettes', () => {
  it.each(LIBRARY.flatMap((d) => SIZES.map((s) => [d.id, s.width, d, s] as const)))(
    '%s à %i px : aucune étiquette sur une autre, pendant tout le mouvement',
    (_, __, def, size) => {
      const { labels, jump } = collisions(def, size);
      expect(labels).toBeLessThan(12);
      // Entre deux images voisines (2° de rotation), une étiquette glisse, elle ne saute pas.
      expect(jump).toBeLessThan(14);
    },
  );
  it('bielle-manivelle : aucune étiquette sur un symbole, à un coin de boîte près', () => {
    const def = findMechanism('bielle-manivelle') as MechanismDef;
    const params = defaultParams(def);
    const view = fitView(samplePoses(def, params), { width: 900, height: 520 }, 64);
    for (const pose of samplePoses(def, params, 180)) {
      const [b, c] = ['B', 'C'].map((id) => {
        const e = pose.scene.find((x) => 'joint' in x && x.joint === id);
        return e && symbolBox(e, view);
      });
      if (!b || !c) throw new Error('Symbole manquant');
      expect(overlapArea(b, c)).toBe(0);
    }
    // Au plus un coin de boîte (5 × 5 px), que ni le texte ni le cercle n'atteignent.
    expect(collisions(def, SIZES[0] as (typeof SIZES)[number]).symbols).toBeLessThan(30);
  });
});

describe('export TikZ', () => {
  it.each(LIBRARY.map((d) => [d.id, d] as const))('%s : document complet, sans valeur invalide', (_, def) => {
    const tex = toTikz(def.at(defaultParams(def), 30), def.name);
    expect(tex).toContain('\\begin{tikzpicture}');
    expect(tex).not.toMatch(/NaN|Infinity|undefined/);
    expect((tex.match(/\{/g) ?? []).length).toBe((tex.match(/\}/g) ?? []).length);
  });
});
