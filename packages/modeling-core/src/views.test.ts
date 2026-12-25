import { describe, expect, it } from 'vitest';
import { emptyProject } from './exercises';
import type { LabEdge, LabNode } from './schema';
import { LAB_VIEWS, projectForView } from './views';

const node = (id: string, kind: LabNode['kind']): LabNode => ({
  id,
  kind,
  name: id,
  position: { x: 0, y: 0 },
});
const edge = (id: string, kind: LabEdge['kind'], source: string, target: string): LabEdge => ({
  id,
  kind,
  source,
  target,
});

describe('vues du laboratoire', () => {
  it('expose huit vues distinctes', () => {
    expect(LAB_VIEWS).toHaveLength(8);
    expect(new Set(LAB_VIEWS.map((view) => view.id)).size).toBe(8);
  });

  it('filtre la lecture sans modifier le projet complet', () => {
    const project = {
      ...emptyProject(),
      nodes: [node('req', 'requirement'), node('block', 'block'), node('actor', 'actor')],
      edges: [edge('rel', 'satisfy', 'req', 'block')],
    };
    const viewed = projectForView(project, 'exigences');
    expect(viewed.nodes.map((item) => item.id)).toEqual(['req', 'block']);
    expect(viewed.edges).toHaveLength(1);
    expect(project.nodes).toHaveLength(3);
    expect(project.edges).toHaveLength(1);
    expect(projectForView(project, 'cas-utilisation').nodes.map((item) => item.id)).toEqual(['actor']);
    expect(projectForView(project, 'cas-utilisation').edges).toHaveLength(0);
  });

  it('ne conserve pas une arête dont une extrémité est masquée', () => {
    const project = {
      ...emptyProject(),
      nodes: [node('a', 'block'), node('b', 'lifeline')],
      edges: [edge('message', 'message', 'a', 'b')],
    };
    expect(projectForView(project, 'sequences').edges).toHaveLength(0);
    expect(projectForView(project, 'bdd').nodes.map((item) => item.id)).toEqual(['a']);
  });
});
