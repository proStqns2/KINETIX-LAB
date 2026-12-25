import { defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { csvFor, samplesFor } from './mechanism';

describe('calculs SimLab', () => {
  it('échantillonne les douze mécanismes sur une course complète', () => {
    expect(LIBRARY).toHaveLength(12);
    for (const def of LIBRARY) {
      const samples = samplesFor(def, defaultParams(def));
      expect(samples, def.id).toHaveLength(181);
      for (const sample of samples) {
        expect(sample.values.every(Number.isFinite), `${def.id} à ${sample.angle}`).toBe(true);
      }
    }
  });

  it('exporte un CSV avec en-tête et 181 positions aux colonnes stables', () => {
    for (const def of LIBRARY) {
      const params = defaultParams(def);
      const outputs = def.at(params, def.driver(params).min).outputs;
      const samples = samplesFor(def, params);
      expect(
        samples.every((sample) => sample.values.length === outputs.length),
        def.id,
      ).toBe(true);
      const csv = csvFor(def, params, samples.slice(0, 10));
      const lines = csv
        .replace(/^\uFEFF/, '')
        .trim()
        .split('\n');
      expect(lines, def.id).toHaveLength(182);
      expect(lines[0]).toContain(outputs[0]?.label ?? 'Position');
      expect(lines.slice(1).every((line) => line.split(',').length === outputs.length + 1)).toBe(true);
    }
    const def = LIBRARY[0];
    if (!def) throw new Error('Bibliothèque vide');
    const lines = csvFor(def, defaultParams(def))
      .replace(/^\uFEFF/, '')
      .trim()
      .split('\n');
    expect(lines[0]).toContain('Position du piston');
    expect(lines[1]).toContain('0.000000');
  });
});
