import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultProject } from '@/shared/project/model';
import { diffProjects } from '@/shared/project/share';
import { useProject } from './project';

const NOW = '2026-12-23T12:00:00.000Z';

describe('store KinetixProject', () => {
  beforeEach(() => {
    useProject.setState({ project: createDefaultProject(() => NOW) });
    useProject.temporal.getState().clear();
  });

  it('applique la précision et le mode au document', () => {
    useProject.getState().setPrecision(6);
    useProject.getState().setMode('ingenieur');
    expect(useProject.getState().project.precision).toBe(6);
    expect(useProject.getState().project.mode).toBe('ingenieur');
    const setPrecision = useProject.getState().setPrecision as (precision: number) => void;
    expect(() => setPrecision(5)).toThrow(/Précision/);
  });

  it('crée, compare et restaure un snapshot', () => {
    const original = useProject.getState().project;
    useProject.getState().setPrecision(6);
    const id = useProject.getState().addSnapshot('Avant réglage');
    useProject.getState().setPrecision(2);
    expect(diffProjects(original, useProject.getState().project)).not.toEqual([]);
    useProject.getState().restoreSnapshot(id);
    expect(useProject.getState().project.precision).toBe(6);
    expect(useProject.getState().project.snapshots).toHaveLength(1);
  });

  it('refuse un mécanisme inconnu sans remplacer le document', () => {
    const before = useProject.getState().project;
    expect(() => useProject.getState().setMechanism({ id: 'inconnu', params: {} })).toThrow(/inconnu/);
    expect(useProject.getState().project).toBe(before);
  });

  it('normalise les paramètres venus du modèle SysML', () => {
    const project = useProject.getState().project;
    useProject.getState().setSysml({
      ...project.models.sysml,
      projectMeta: {
        ...project.models.sysml.projectMeta,
        mechanismId: 'plateforme-guillesee',
        params: { e: 9999, c: 80 },
      },
    });
    const mechanism = useProject.getState().project.models.mechanism;
    expect('id' in mechanism && mechanism.id).toBe('plateforme-double-glissiere');
    expect('params' in mechanism && mechanism.params.e).toBe(100);
  });
});
