import { findMechanism, LIBRARY } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { emptyProject, findExercise, LAB_EXERCISES, projectForExercise } from './exercises';
import { mechanicalSnapshot } from './mechanics';
import type { LabEdge, LabNode, LabProject } from './schema';
import { complianceScore, traceabilityIndex } from './traceability';
import { validateProject } from './validator';

const node = (id: string, kind: LabNode['kind'], name = id, extra: Partial<LabNode> = {}): LabNode => ({
  id,
  kind,
  name,
  position: { x: 0, y: 0 },
  ...(kind === 'requirement' ? { text: 'Le système respecte l’exigence.' } : {}),
  ...extra,
});
const edge = (
  id: string,
  kind: LabEdge['kind'],
  source: string,
  target: string,
  extra: Partial<LabEdge> = {},
): LabEdge => ({ id, kind, source, target, ...extra });

const exercise = (id: string) => {
  const value = findExercise(id);
  if (!value) throw new Error(`Exercice de test absent : ${id}`);
  return value;
};

describe('laboratoire SysML/UML', () => {
  it('calcule les grandeurs de la bielle depuis le moteur existant', () => {
    const bielleManivelle = findMechanism('bielle-manivelle');
    if (!bielleManivelle) throw new Error('Mécanisme de test absent');
    const snapshot = mechanicalSnapshot(bielleManivelle, { r: 46, l: 180, e: 0 });
    expect(snapshot.lambda).toBeCloseTo(46 / 180, 12);
    expect(snapshot.c).toBe(92);
    expect(snapshot.stroke).toBeCloseTo(92, 12);
    expect(snapshot.fullRotation).toBe(true);
    expect(snapshot.mobility).toBe(1);
    expect(snapshot.hyperstatic).toBe(0);
    expect(snapshot.grubler).toBe(1);
    expect(snapshot.kutzbach).toBe(-2);
    expect(snapshot.verified).toBe(true);
  });

  it('recalcule un instantané vérifié pour chaque mécanisme de bibliothèque', () => {
    for (const def of LIBRARY) {
      const snapshot = mechanicalSnapshot(
        def,
        Object.fromEntries(def.params.map((param) => [param.id, param.default])),
      );
      expect(snapshot.verified, def.id).toBe(true);
      expect(snapshot.message, def.id).toBeNull();
    }
  });

  it('refuse une rotation complète lorsque |e| + r >= l', () => {
    const bielleManivelle = findMechanism('bielle-manivelle');
    if (!bielleManivelle) throw new Error('Mécanisme de test absent');
    const snapshot = mechanicalSnapshot(bielleManivelle, { r: 46, l: 46, e: 0 });
    expect(snapshot.verified).toBe(false);
    expect(snapshot.fullRotation).toBe(false);
    expect(snapshot.message).toContain('tour complet');
  });

  it('ne valide jamais un objectif dont la règle est inconnue', () => {
    const base = exercise('tp-01-exigences');
    const invalid = {
      ...base,
      objectives: [
        {
          id: 'ob-inconnue',
          label: 'Objectif invalide',
          ruleId: 'regle-inexistante',
          expectation: 'absent' as const,
        },
      ],
    };
    const result = validateProject(emptyProject(), invalid);
    expect(result.score.validated).toBe(0);
    expect(result.valid).toBe(false);
  });

  it('scoring exact et absence d’objectif explicite', () => {
    expect(complianceScore([]).label).toBe('Aucun objectif actif');
    expect(complianceScore([{ passed: true }, { passed: false }]).percent).toBe(50);
  });

  it('valide la solution du TP 01', () => {
    const project = emptyProject();
    project.nodes = [node('req-1', 'requirement'), node('bloc-1', 'block')];
    project.edges = [edge('rel-1', 'satisfy', 'req-1', 'bloc-1')];
    const result = validateProject(project, exercise('tp-01-exigences'));
    expect(result.errors).toHaveLength(0);
    expect(result.score).toMatchObject({ validated: 2, total: 2, percent: 100 });
    expect(result.traceability).toHaveLength(1);
  });

  it('signale une exigence orpheline sans la masquer', () => {
    const project = emptyProject();
    project.nodes = [node('req-1', 'requirement')];
    const result = validateProject(project, exercise('tp-01-exigences'));
    expect(result.warnings.some((item) => item.ruleId === 'requirement-linked')).toBe(true);
    expect(result.score.validated).toBe(1);
  });

  it('valide la solution du TP 02 avec interface, flux et allocation', () => {
    const project = emptyProject();
    project.nodes = [
      node('req-2', 'requirement'),
      node('bloc-2', 'block', 'Manivelle'),
      node('interface-2', 'interfaceBlock', 'Interface énergie', {
        attributes: [{ name: 'puissance', type: 'W', visibility: 'public' }],
        port: { direction: 'inout', flow: 'énergie' },
      }),
    ];
    project.edges = [
      edge('rel-2', 'satisfy', 'req-2', 'bloc-2'),
      edge('alloc-2', 'allocate', 'interface-2', 'bloc-2'),
    ];
    const result = validateProject(project, exercise('tp-02-interfaces'));
    expect(result.errors).toHaveLength(0);
    expect(result.score).toMatchObject({ validated: 4, total: 4, percent: 100 });
  });

  it('contrôle les messages et transitions UML', () => {
    const project = emptyProject();
    project.nodes = [
      node('a', 'lifeline'),
      node('b', 'lifeline'),
      node('s1', 'umlState'),
      node('s2', 'umlState'),
    ];
    project.edges = [edge('m1', 'message', 'a', 's1'), edge('t1', 'transition', 's1', 's2')];
    const result = validateProject(project, exercise('tp-03-uml'));
    expect(result.errors.map((item) => item.ruleId)).toEqual(
      expect.arrayContaining(['messages-on-lifelines', 'transition-event']),
    );
    expect(result.score.total).toBe(3);
  });

  it('valide la solution du TP 03', () => {
    const project = emptyProject();
    project.nodes = [
      node('a', 'lifeline'),
      node('b', 'lifeline'),
      node('s1', 'umlState'),
      node('s2', 'umlState'),
    ];
    project.edges = [
      edge('m1', 'message', 'a', 'b'),
      edge('t1', 'transition', 's1', 's2', { event: 'demarrer' }),
    ];
    const result = validateProject(project, exercise('tp-03-uml'));
    expect(result.errors).toHaveLength(0);
    expect(result.score).toMatchObject({ validated: 3, total: 3, percent: 100 });
  });

  it('produit trois exercices et un index dérivé', () => {
    expect(LAB_EXERCISES).toHaveLength(3);
    const project: LabProject = projectForExercise(exercise('tp-01-exigences'));
    expect(project.projectMeta.exerciseId).toBe('tp-01-exigences');
    expect(traceabilityIndex(project)).toEqual([]);
  });

  it('signale N/A sur un modèle vide sans inventer un score', () => {
    const project = emptyProject();
    const withExercise = validateProject(project, exercise('tp-01-exigences'));
    expect(withExercise.emptyModel).toBe(true);
    expect(withExercise.score.label).toBe('N/A — modèle vide');
    expect(withExercise.score.percent).toBeNull();
    expect(withExercise.valid).toBe(false);
    const withoutExercise = validateProject(project, null);
    expect(withoutExercise.score.label).toBe('Aucun objectif actif');
    expect(withoutExercise.emptyModel).toBe(true);
  });
});
