import { emptyProject } from '@kinetix/modeling-core';
import { describe, expect, it } from 'vitest';
import { renderProjectSvg } from './svg';

describe('export SVG du laboratoire', () => {
  it('rend les nœuds et échappe le texte utilisateur', () => {
    const project = emptyProject();
    project.nodes = [{ id: 'a', kind: 'block', name: '<Manivelle & bielle>', position: { x: 0, y: 0 } }];
    const svg = renderProjectSvg(project);
    expect(svg).toContain('&lt;Manivelle &amp; bielle&gt;');
    expect(svg).not.toContain('<Manivelle');
    expect(svg).toContain('<svg');
  });

  it('produit un fichier autonome sans script ni référence externe', () => {
    const project = emptyProject();
    project.nodes = [{ id: 'a', kind: 'block', name: 'Bloc', position: { x: 0, y: 0 } }];
    const svg = renderProjectSvg(project);
    expect(svg).not.toMatch(/script|foreignObject|href=["']https?:\/\//i);
  });
});
