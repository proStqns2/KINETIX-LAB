import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { parseJointOverrides, withJointOverrides } from './editor-model';
import { filterIsoCatalog, ISO_CATALOG } from './iso-catalog';

const def = findMechanism('bielle-manivelle');
if (!def) throw new Error('Mécanisme de test absent');

describe('éditeur ISO local', () => {
  it('expose les 20 symboles avec les quatre comptes demandés', () => {
    expect(ISO_CATALOG).toHaveLength(20);
    expect(filterIsoCatalog('', 'all')).toHaveLength(20);
    expect(filterIsoCatalog('', 'iso')).toHaveLength(12);
    expect(filterIsoCatalog('', 'transmission')).toHaveLength(5);
    expect(filterIsoCatalog('', 'action')).toHaveLength(3);
    expect(filterIsoCatalog('ISO-R', 'all').map((entry) => entry.id)).toContain('pivot');
  });

  it('change le type et le symbole sans muter la définition source', () => {
    const edited = withJointOverrides(def, { A: { type: 'glissiere', point: [10, 20, 0] } });
    const state = edited.at(defaultParams(def), 0);
    expect(state.joints.find((joint) => joint.id === 'A')?.type).toBe('glissiere');
    expect(state.outputs).toEqual([]);
    expect(
      state.scene.some((element) => 'joint' in element && element.joint === 'A' && element.kind === 'slider'),
    ).toBe(true);
    expect(def.at(defaultParams(def), 0).joints.find((joint) => joint.id === 'A')?.type).not.toBe(
      'glissiere',
    );
  });

  it('refuse un type ou une coordonnée invalide', () => {
    expect(() => parseJointOverrides({ A: { type: 'inconnu' } })).toThrow();
    expect(() => parseJointOverrides({ A: { point: [0, Number.NaN, 0] } })).toThrow();
  });
});
