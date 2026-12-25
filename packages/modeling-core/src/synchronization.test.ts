import { defaultParams, findMechanism } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import { emptyProject } from './exercises';
import { applyIsoSync, mechanismToProject, projectToIso, repairProject } from './synchronization';

const def = findMechanism('bielle-manivelle');
if (!def) throw new Error('Mécanisme de test absent');

describe('passerelle ISO 3952 ↔ SysML', () => {
  it('crée des classes et des liaisons à partir de la pose réelle', () => {
    const project = mechanismToProject(def, defaultParams(def), emptyProject());
    expect(project.nodes.some((node) => node.kind === 'block')).toBe(true);
    expect(project.nodes.some((node) => node.kind === 'requirement')).toBe(true);
    expect(project.edges.some((edge) => edge.id.startsWith('iso-joint-'))).toBe(true);
    expect(project.projectMeta.mechanismId).toBe(def.id);
  });

  it('conserve les éléments manuels valides et refuse un mécanisme inconnu', () => {
    const project = mechanismToProject(def, defaultParams(def), emptyProject());
    const custom = {
      ...project,
      nodes: [
        ...project.nodes,
        {
          id: 'note-manuelle',
          kind: 'block' as const,
          name: 'Note manuelle',
          position: { x: 1, y: 2 },
        },
      ],
    };
    const next = mechanismToProject(def, defaultParams(def), custom);
    expect(next.nodes.some((node) => node.id === 'note-manuelle')).toBe(true);
    expect(() => applyIsoSync(project, { mechanismId: 'inconnu' })).toThrow();
  });

  it('répare seulement les doublons et arêtes orphelines', () => {
    const project = mechanismToProject(def, defaultParams(def), emptyProject());
    const firstEdge = project.edges[0];
    if (!firstEdge) throw new Error('Arête de test absente');
    const damaged = {
      ...project,
      edges: [...project.edges, { ...firstEdge, id: 'orpheline', source: 'absent' }],
    };
    const result = repairProject(damaged);
    expect(result.repairs.length).toBeGreaterThan(0);
    expect(
      result.project.edges.every((edge) => result.project.nodes.some((node) => node.id === edge.source)),
    ).toBe(true);
  });

  it('exporte uniquement la provenance et la pose connues', () => {
    const project = mechanismToProject(def, defaultParams(def), emptyProject());
    const iso = projectToIso(project);
    expect(iso.mechanismId).toBe(def.id);
    expect(iso.joints.length).toBeGreaterThan(0);
    expect(iso.thetaDeg).toBeNull();
  });
});
