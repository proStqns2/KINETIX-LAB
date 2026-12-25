import { defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { csvFor, samplesFor } from './mechanism';

describe('calculs SimLab', () => {
  it('échantillonne les dix mécanismes sur une course complète', () => {
    expect(LIBRARY).toHaveLength(10);
    for (const def of LIBRARY) {
      const samples = samplesFor(def, defaultParams(def));
      expect(samples, def.id).toHaveLength(181);
      for (const sample of samples) {
        expect(sample.values.every(Number.isFinite), `${def.id} à ${sample.angle}`).toBe(true);
      }
    }
  });

  it('exporte un CSV avec en-tête et 181 positions', () => {
    const def = LIBRARY[0];
    if (!def) throw new Error('Bibliothèque vide');
    const csv = csvFor(def, defaultParams(def));
    const lines = csv
      .replace(/^\uFEFF/, '')
      .trim()
      .split('\n');
    expect(lines).toHaveLength(182);
    expect(lines[0]).toContain('Position du piston');
    expect(lines[1]).toContain('0.000000');
  });
});
