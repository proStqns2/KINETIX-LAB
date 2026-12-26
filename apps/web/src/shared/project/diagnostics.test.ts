import { describe, expect, it } from 'vitest';
import { autoCorrectProject, diagnoseProject } from './diagnostics';
import { createDefaultProject } from './model';

const NOW = '2026-12-23T12:00:00.000Z';

describe('diagnostic déterministe du projet', () => {
  it('contrôle les mécanismes, le circuit et l’asservissement sans appel réseau', () => {
    const result = diagnoseProject(createDefaultProject(() => NOW));
    expect(result.checks.map((item) => item.id)).toEqual(
      expect.arrayContaining(['mechanism-assembly', 'circuit', 'control', 'cad', 'sysml-empty']),
    );
    expect(result.checks.find((item) => item.id === 'circuit')?.severity).toBe('ok');
    expect(result.checks.find((item) => item.id === 'control')?.severity).toBe('ok');
    expect(result.errors).toBe(0);
  });

  it('propose une correction explicite pour une exigence vide', () => {
    const project = createDefaultProject(() => NOW);
    const withRequirement = {
      ...project,
      models: {
        ...project.models,
        sysml: {
          ...project.models.sysml,
          nodes: [
            ...project.models.sysml.nodes,
            {
              id: 'req-1',
              kind: 'requirement' as const,
              name: 'Stabilité',
              position: { x: 0, y: 0 },
              text: '   ',
            },
          ],
        },
      },
    };
    const result = autoCorrectProject(withRequirement);
    expect(result.corrections).toHaveLength(1);
    expect(result.project.models.sysml.nodes.at(-1)?.text).toBe('Exigence à préciser : Stabilité');
    expect(result.project).not.toBe(project);
  });
});
