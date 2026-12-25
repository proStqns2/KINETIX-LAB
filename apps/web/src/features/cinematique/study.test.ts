import { defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { buildStudy } from './study';

describe('parcours Cinématique', () => {
  it('produit les sept étapes à partir du modèle courant', () => {
    const def = LIBRARY[0];
    if (!def) throw new Error('Bibliothèque vide');
    const params = defaultParams(def);
    const steps = buildStudy(def, params, def.driver(params).min);
    expect(steps.map((step) => step.id)).toEqual([
      'modele',
      'dimensions',
      'pose',
      'classes',
      'liaisons',
      'mobilite',
      'bilan',
    ]);
    expect(steps[5]?.facts).toContainEqual({ label: 'Mobilité m', value: expect.any(String) });
    expect(steps[6]?.facts.length).toBeGreaterThan(0);
  });

  it('recalcule les grandeurs lorsque la pose change', () => {
    const def = LIBRARY[0];
    if (!def) throw new Error('Bibliothèque vide');
    const params = defaultParams(def);
    const driver = def.driver(params);
    const start = buildStudy(def, params, driver.min);
    const quarter = buildStudy(def, params, driver.min + (driver.max - driver.min) * 0.25);
    expect(start[2]?.facts).not.toEqual(quarter[2]?.facts);
  });
});
