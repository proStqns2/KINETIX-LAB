import { ModelingAiSuggestion } from './ai';
import type { LabProject } from './schema';

/**
 * Fusion relue par l’utilisateur. Les identifiants de position et d’arêtes sont locaux ;
 * le LLM ne fournit ni coordonnées, ni SVG, ni diagnostic.
 */
export function mergeAiSuggestion(project: LabProject, input: ModelingAiSuggestion): LabProject {
  const suggestion = ModelingAiSuggestion.parse(input);
  if (suggestion.nodes.length === 0 && suggestion.edges.length === 0) {
    throw new Error('La suggestion ne contient aucun nœud ou aucune arête.');
  }
  const nodes = [...project.nodes];
  const edges = [...project.edges];
  const nodeIds = new Set(nodes.map((node) => node.id));
  const allIds = new Set([...nodeIds, ...edges.map((edge) => edge.id)]);
  for (const item of suggestion.nodes) {
    if (allIds.has(item.id)) throw new Error(`L’identifiant ${item.id} existe déjà.`);
    const index = nodes.length;
    nodes.push({
      ...item,
      position: { x: 60 + (index % 4) * 230, y: 60 + Math.floor(index / 4) * 140 },
    });
    nodeIds.add(item.id);
    allIds.add(item.id);
  }
  const relations = new Set(edges.map((edge) => `${edge.source}:${edge.target}:${edge.kind}`));
  for (const [index, item] of suggestion.edges.entries()) {
    if (!nodeIds.has(item.source) || !nodeIds.has(item.target)) {
      throw new Error(`L’arête ${index + 1} référence un nœud absent.`);
    }
    if (item.source === item.target) throw new Error(`L’arête ${index + 1} est réflexive.`);
    const relation = `${item.source}:${item.target}:${item.kind}`;
    if (relations.has(relation)) throw new Error(`L’arête ${index + 1} est un doublon.`);
    let sequence = project.edges.length + index + 1;
    let edgeId = `ai-edge-${sequence}`;
    while (allIds.has(edgeId)) edgeId = `ai-edge-${++sequence}`;
    edges.push({ id: edgeId, ...item });
    allIds.add(edgeId);
    relations.add(relation);
  }
  return { ...project, nodes, edges };
}
