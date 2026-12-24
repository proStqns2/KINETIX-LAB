import type { LabNode, LabProject } from '@kinetix/modeling-core';
import { sanitizeSvg } from '@kinetix/viz';
import { EDGE_LABELS, NODE_LABELS } from './graph';

const escapeXml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&apos;',
    };
    return entities[character] as string;
  });

const dimensions = (node: LabNode): { width: number; height: number } => {
  if (node.kind === 'requirement') return { width: 190, height: 86 };
  if (node.kind === 'lifeline') return { width: 120, height: 180 };
  if (node.kind === 'umlState' || node.kind === 'state') return { width: 150, height: 76 };
  return { width: 180, height: 76 };
};

const color = (node: LabNode): string => {
  if (node.kind === 'requirement') return '#fef3c7';
  if (node.kind === 'interfaceBlock') return '#dbeafe';
  if (node.kind === 'lifeline' || node.kind === 'umlState' || node.kind === 'state') return '#ede9fe';
  return '#f1f5f9';
};

const rounded = (value: number): string => String(Math.round(value * 100) / 100);

/** SVG autonome : seules des formes et du texte échappé sont produits localement. */
export function renderProjectSvg(project: LabProject): string {
  const nodes = project.nodes.map((node) => ({ node, ...dimensions(node) }));
  const minX = Math.min(0, ...nodes.map(({ node }) => node.position.x));
  const minY = Math.min(0, ...nodes.map(({ node }) => node.position.y));
  const maxX = Math.max(640, ...nodes.map(({ node, width }) => node.position.x + width));
  const maxY = Math.max(360, ...nodes.map(({ node, height }) => node.position.y + height));
  const width = maxX - minX + 40;
  const height = maxY - minY + 40;
  const at = (node: LabNode) => ({ x: node.position.x - minX + 20, y: node.position.y - minY + 20 });
  const byId = new Map(nodes.map((item) => [item.node.id, item]));
  const edges = project.edges.flatMap((edge) => {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) return [];
    const a = at(source.node);
    const b = at(target.node);
    const x1 = a.x + source.width / 2;
    const y1 = a.y + source.height / 2;
    const x2 = b.x + target.width / 2;
    const y2 = b.y + target.height / 2;
    const label = edge.label || EDGE_LABELS[edge.kind];
    return [
      `<line x1="${rounded(x1)}" y1="${rounded(y1)}" x2="${rounded(x2)}" y2="${rounded(y2)}" stroke="#64748b" stroke-width="1.5" />`,
      `<text x="${rounded((x1 + x2) / 2)}" y="${rounded((y1 + y2) / 2 - 6)}" text-anchor="middle" font-size="11" fill="#475569">${escapeXml(label)}</text>`,
    ];
  });
  const shapes = nodes.flatMap(({ node, width: nodeWidth, height: nodeHeight }) => {
    const point = at(node);
    return [
      `<rect x="${rounded(point.x)}" y="${rounded(point.y)}" width="${nodeWidth}" height="${nodeHeight}" rx="8" fill="${color(node)}" stroke="#475569" />`,
      `<text x="${rounded(point.x + 10)}" y="${rounded(point.y + 24)}" font-size="13" font-weight="600" fill="#0f172a">${escapeXml(node.name)}</text>`,
      `<text x="${rounded(point.x + 10)}" y="${rounded(point.y + 43)}" font-size="11" fill="#475569">${escapeXml(NODE_LABELS[node.kind])}</text>`,
      node.text
        ? `<text x="${rounded(point.x + 10)}" y="${rounded(point.y + 62)}" font-size="10" fill="#475569">${escapeXml(node.text.slice(0, 42))}</text>`
        : '',
    ];
  });
  return sanitizeSvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${rounded(width)}" height="${rounded(height)}" viewBox="0 0 ${rounded(width)} ${rounded(height)}"><title>${escapeXml(project.projectMeta.title)}</title><desc>Diagramme déterministe KINETIX LAB</desc><g font-family="Arial, sans-serif">${edges.join('')}${shapes.join('')}</g></svg>`,
  );
}
