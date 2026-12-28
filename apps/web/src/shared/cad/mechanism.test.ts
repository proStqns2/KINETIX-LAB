import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import type { MechanismSpec } from '@kinetix/spark-core';
import { describe, expect, it } from 'vitest';
import { cadModelFromMechanism, cadModelFromSpec, parseCadMechanismInput } from './mechanism';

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

describe('adapter spec IA → CAO', () => {
  const spec: MechanismSpec = {
    name: 'Pantographe IA',
    summary: 'Mécanisme généré par l’IA',
    space: 'plan',
    bodies: [
      { id: 'b1', name: 'Bâti', ground: true },
      { id: 'b2', name: 'Levier', ground: false },
      { id: 'b3', name: 'Bras', ground: false },
    ],
    joints: [
      { id: 'j1', type: 'pivot', a: 'b1', b: 'b2', point: [0, 0, 0], axis: [0, 0, 1] },
      { id: 'j2', type: 'pivot', a: 'b2', b: 'b3', point: [40, 0, 0], axis: [0, 0, 1] },
    ],
  };

  it('construit un modèle 3D réel à partir d’un spec IA', () => {
    const model = cadModelFromSpec(spec);
    expect(model.parts.length).toBeGreaterThan(0);
    expect(model.name).toContain('modèle IA');
    // Chaque pièce est une primitive validée, pas un placeholder.
    for (const part of model.parts) {
      expect(['box', 'cylinder', 'sphere', 'mesh']).toContain(part.kind);
      expect(part.dimensions?.width).toBeGreaterThan(0);
    }
  });

  it('nomme le modèle avec le nom du spec IA', () => {
    expect(cadModelFromSpec(spec).name).toContain('Pantographe IA');
  });
});
