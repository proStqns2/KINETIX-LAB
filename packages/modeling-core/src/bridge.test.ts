import { describe, expect, it } from 'vitest';
import {
  labSearchFor,
  parseLabSearch,
  projectFromSparkSearch,
  sparkSearchFor,
  tryParseLabSearch,
} from './bridge';
import { emptyProject } from './exercises';

describe('pont SI-Spark / SysML-UML', () => {
  it('conserve m, r, l, e et les paramètres supportés', () => {
    const project = emptyProject();
    project.projectMeta.params = { r: 46, l: 180, e: 0 };
    expect(parseLabSearch({ m: 'bielle-manivelle', r: '46', l: '180', e: '0', ignored: 'x' })).toEqual({
      m: 'bielle-manivelle',
      r: 46,
      l: 180,
      e: 0,
    });
    expect(sparkSearchFor(project)).toEqual({ m: 'bielle-manivelle', r: 46, l: 180, e: 0 });
    expect(labSearchFor(project)).toMatchObject({ m: 'bielle-manivelle', r: 46, l: 180, e: 0 });
  });

  it('applique les valeurs de l’URL sans conserver une clé inconnue', () => {
    const project = emptyProject();
    const next = projectFromSparkSearch(project, {
      m: 'bielle-manivelle',
      r: '50',
      l: '200',
      e: '-2',
      other: 99,
    });
    expect(next.projectMeta.params).toEqual({ r: 50, l: 200, e: -2 });
    expect(next.projectMeta.params).not.toHaveProperty('other');
  });

  it('respecte les bornes et ignore les paramètres non supportés', () => {
    expect(() => parseLabSearch({ m: 'bielle-manivelle', r: 1000 })).toThrow();
    expect(parseLabSearch({ m: 'bras-2r', l: 'not-a-number', ignored: 'x' })).toEqual({ m: 'bras-2r' });
  });

  it('refuse une mechanism ou une valeur invalide', () => {
    expect(() => parseLabSearch({ m: 'inconnu' })).toThrow();
    expect(() => parseLabSearch({ r: '' })).toThrow();
    expect(tryParseLabSearch({ l: 'abc' }).ok).toBe(false);
  });
});
