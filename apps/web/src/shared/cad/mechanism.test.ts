import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { cadModelFromMechanism, parseCadMechanismInput } from './mechanism';

const def = findMechanism('bielle-manivelle');
if (!def) throw new Error('Mécanisme de test absent');

describe('adapter cinématique → CAO', () => {
  it('construit des primitives Zod depuis la pose réelle', () => {
    const model = cadModelFromMechanism(def, defaultParams(def), 45);
    expect(model.parts.length).toBeGreaterThan(0);
    expect(model.name).toContain('45');
    expect(() =>
      parseCadMechanismInput({ mechanismId: def.id, params: defaultParams(def), thetaDeg: 45 }),
    ).not.toThrow();
  });

  it('refuse un mécanisme inconnu et borne la pose', () => {
    expect(() => parseCadMechanismInput({ mechanismId: 'absent', params: {} })).toThrow();
    const model = cadModelFromMechanism(def, defaultParams(def), 100000);
    expect(model.name).toContain('360');
  });
});
