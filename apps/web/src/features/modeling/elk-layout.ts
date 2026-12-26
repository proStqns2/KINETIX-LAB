import ELK from 'elkjs/lib/elk.bundled.js';
import { type LayoutRequest, toElkGraph } from './layout';

let engine: InstanceType<typeof ELK> | null = null;

/**
 * ELK dans le thread principal : elk.bundled.js ne peut pas créer son worker imbriqué
 * depuis un worker de module. Les graphes du laboratoire sont petits, la version
 * synchrone de elkjs reste non bloquante et le repli grille reste disponible.
 */
export async function runElkLayout(
  request: LayoutRequest,
): Promise<Record<string, { x: number; y: number }>> {
  engine ??= new ELK();
  const graph = await engine.layout(toElkGraph(request));
  return Object.fromEntries(
    (graph.children ?? []).map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }]),
  );
}
