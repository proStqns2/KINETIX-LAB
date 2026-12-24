import { describe, expect, it } from 'vitest';
import { gridLayout, strategyFor, toElkGraph } from './layout';

describe('layout ELK du laboratoire', () => {
  it('choisit une stratégie par vue', () => {
    expect(strategyFor('sysml')).toBe('layered');
    expect(strategyFor('uml')).toBe('force');
    expect(strategyFor('hybride')).toBe('layered');
  });

  it('transmet la topologie sans inventer de coordonnées', () => {
    const graph = toElkGraph({
      requestId: 'req-1',
      mode: 'sysml',
      nodes: [
        { id: 'a', kind: 'block' },
        { id: 'b', kind: 'requirement' },
      ],
      edges: [{ id: 'e1', source: 'a', target: 'b' }],
    });
    expect(graph.children?.map((node) => node.id)).toEqual(['a', 'b']);
    expect(graph.children?.every((node) => node.x === undefined && node.y === undefined)).toBe(true);
    expect(graph.edges?.[0]).toMatchObject({ sources: ['a'], targets: ['b'] });
  });

  it('fournit un repli local explicite et déterministe', () => {
    expect(gridLayout([{ id: 'a' }, { id: 'b' }])).toEqual({ a: { x: 40, y: 40 }, b: { x: 270, y: 40 } });
  });
});
