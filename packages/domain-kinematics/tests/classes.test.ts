import { describe, expect, it } from 'vitest';
import {
  analyzeMobility,
  defaultParams,
  equivalenceClasses,
  findMechanism,
  genericState,
  type Joint,
  type Mechanism,
  normalizeMechanism,
} from '../src/index';

const mechanism = (): Mechanism => {
  const def = findMechanism('bielle-manivelle');
  if (!def) throw new Error('Mécanisme de référence absent.');
  return genericState(def, defaultParams(def));
};

describe('classes d’équivalence', () => {
  it('regroupe les pièces fixes sans compter l’assemblage interne comme une liaison', () => {
    const base = mechanism();
    const fixedGuide: Joint = {
      id: 'F',
      type: 'encastrement',
      bodies: ['bati', 'guide-fixe'],
      point: [0, 0, 0],
      axis: [0, 0, 1],
    };
    const grouped: Mechanism = {
      bodies: [...base.bodies, { id: 'guide-fixe', name: 'Guide fixe', classId: 'bati', ground: true }],
      joints: [...base.joints, fixedGuide],
    };

    const classes = equivalenceClasses(grouped);
    const normalized = normalizeMechanism(grouped);
    expect(classes).toHaveLength(4);
    expect(classes.find((group) => group.id === 'bati')?.members).toHaveLength(2);
    expect(normalized.bodies).toHaveLength(4);
    expect(normalized.joints.map((joint) => joint.id)).toEqual(base.joints.map((joint) => joint.id));

    const before = analyzeMobility(base, 'plan');
    const after = analyzeMobility(grouped, 'plan');
    expect({ S: after.S, L: after.L, m: after.m, h: after.h, rc: after.rc }).toEqual({
      S: before.S,
      L: before.L,
      m: before.m,
      h: before.h,
      rc: before.rc,
    });
  });

  it('refuse deux classes de bâti au lieu de choisir silencieusement', () => {
    const base = mechanism();
    expect(() =>
      equivalenceClasses({
        ...base,
        bodies: [...base.bodies, { id: 'autre-bati', name: 'Autre bâti', ground: true }],
      }),
    ).toThrow('une seule classe de bâti');
  });
});
