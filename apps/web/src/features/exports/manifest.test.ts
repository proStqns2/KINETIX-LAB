import { defaultParams, LIBRARY } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { exportStem, mechanismDocument, slugify } from './manifest';

describe('documents d’export', () => {
  it('normalise les noms de fichiers', () => {
    expect(slugify('Bielle-manivelle 3D')).toBe('bielle-manivelle-3d');
    expect(slugify('Étau !')).toBe('etau');
  });

  it('écrit une configuration et une pose relisibles', () => {
    const def = LIBRARY[0];
    if (!def) throw new Error('Bibliothèque vide');
    const params = defaultParams(def);
    const q = def.driver(params).min;
    const document = JSON.parse(mechanismDocument(def, params, q));
    expect(document.format).toBe('kinetix-mechanism');
    expect(document.mechanism.id).toBe(def.id);
    expect(document.params).toEqual(params);
    expect(document.pose.angle).toBe(q);
    expect(document.bodies.length).toBeGreaterThan(0);
    expect(document.joints.length).toBeGreaterThan(0);
    expect(exportStem(def, q)).toContain('-0');
  });
});
