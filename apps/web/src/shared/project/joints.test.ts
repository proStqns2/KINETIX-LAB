import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { applyProjectJointSet, parseProjectJointSet, validateProjectJointSet } from './joints';

const def = findMechanism('bielle-manivelle');
if (!def) throw new Error('bibliothèque incomplète');
const state = def.at(defaultParams(def), def.driver(defaultParams(def)).min);
const joints = state.joints.map((joint) => ({ ...joint }));
const firstJoint = joints[0];
if (!firstJoint) throw new Error('Le mécanisme de test doit avoir une liaison.');

describe('ensembles de liaisons du projet', () => {
  it('valide les identifiants, les solides et les axes', () => {
    expect(validateProjectJointSet(state, joints)).toBeNull();
    expect(validateProjectJointSet(state, [{ ...firstJoint, id: firstJoint.id }])).toBeNull();
    expect(
      validateProjectJointSet(state, [
        { ...firstJoint, bodies: ['inconnu', 'manivelle'] as [string, string] },
      ]),
    ).toMatch(/solide inconnu/);
    expect(validateProjectJointSet(state, [{ ...firstJoint, axis: [0, 0, 0] }])).toMatch(/axe nul/);
  });

  it('parse les données persistées sans perdre les vecteurs', () => {
    const parsed = parseProjectJointSet(joints);
    expect(parsed).toEqual(joints);
    expect(parsed[0]?.point).toEqual(joints[0]?.point);
  });

  it('applique un ensemble complet sans modifier la définition de bibliothèque', () => {
    const edited = applyProjectJointSet(state, []);
    expect(edited.joints).toEqual([]);
    expect(state.joints.length).toBeGreaterThan(0);
    expect(def.at(defaultParams(def), 0).joints.length).toBeGreaterThan(0);
  });
});
