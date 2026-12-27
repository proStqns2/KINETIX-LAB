import type { NodeKind, Workflow } from '@kinetix/agents-core';

const TINT: Partial<Record<NodeKind, string>> = {
  trigger: 'var(--k-warn)',
  agent: 'var(--k-accent)',
  condition: 'var(--k-warn)',
  output: 'var(--k-ok)',
};
/** Échelle d'affichage : le plus petit texte (15) reste au-dessus de 12 px. */
const SCALE = 0.82;
const RESOURCE = 'var(--k-spark)';
const resource = (kind: NodeKind): boolean => kind === 'model' || kind === 'memory' || kind === 'tool';
const size = (kind: NodeKind): [number, number] =>
  kind === 'agent' ? [208, 72] : resource(kind) ? [128, 56] : [160, 56];

/** Aperçu statique du workflow réel : mêmes nœuds, mêmes positions que dans l'éditeur. */
export function Diagram({ workflow }: { workflow: Workflow }) {
  if (workflow.nodes.length === 0) {
    return (
      <p role="status" className="p-6 text-ink-muted">
        Ce workflow ne contient aucun nœud. Ajoutez un nœud dans l’éditeur pour afficher le diagramme.
      </p>
    );
  }
  const boxes = workflow.nodes.map((n) => {
    const [w, h] = size(n.kind);
    return { n, w, h, x: n.position.x, y: n.position.y };
  });
  const find = (id: string) => boxes.find((b) => b.n.id === id);
  const x0 = Math.min(...boxes.map((b) => b.x)) - 24;
  const y0 = Math.min(...boxes.map((b) => b.y)) - 16;
  const width = Math.max(...boxes.map((b) => b.x + b.w)) - x0 + 24;
  const height = Math.max(...boxes.map((b) => b.y + b.h)) - y0 + 44;

  return (
    <section
      aria-label="Aperçu du workflow"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: zone défilante, à atteindre au clavier
      tabIndex={0}
      className="overflow-x-auto px-4 pb-3 sm:px-6"
    >
      <svg
        viewBox={`${x0} ${y0} ${width} ${height}`}
        role="img"
        aria-label={`Workflow : ${workflow.nodes
          .filter((n) => !resource(n.kind))
          .map((n) => n.label)
          .join(', puis ')}`}
        width={width * SCALE}
        height={height * SCALE}
        className="engineering-reveal mx-auto block max-w-none"
      >
        {workflow.edges.map((e) => {
          const [a, b] = [find(e.source), find(e.target)];
          if (!a || !b) return null;
          if (e.slot !== 'main') {
            const at = { model: 0.2, memory: 0.5, tool: 0.8 }[e.slot];
            const [x1, y1, x2, y2] = [a.x + a.w / 2, a.y, b.x + b.w * at, b.y + b.h];
            const mid = (y1 + y2) / 2;
            return (
              <path
                key={e.id}
                d={`M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`}
                className="engineering-flow"
                fill="none"
                stroke="var(--k-line-strong)"
                strokeWidth={2}
                strokeDasharray="5 5"
              />
            );
          }
          const [x1, y1, x2, y2] = [a.x + a.w, a.y + a.h / 2, b.x, b.y + b.h / 2];
          const mid = (x1 + x2) / 2;
          return (
            <path
              key={e.id}
              d={`M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`}
              className="engineering-flow"
              fill="none"
              stroke="var(--k-line-strong)"
              strokeWidth={2.5}
            />
          );
        })}
        {boxes.map(({ n, x, y, w, h }) =>
          resource(n.kind) ? (
            <g key={n.id} className="engineering-node">
              <circle
                cx={x + w / 2}
                cy={y + h / 2}
                r={24}
                fill="var(--k-surface)"
                stroke={RESOURCE}
                strokeWidth={2}
              />
              <circle cx={x + w / 2} cy={y + h / 2} r={6} fill={RESOURCE} />
              <text x={x + w / 2} y={y + h + 18} textAnchor="middle" fontSize={15} fill="var(--k-ink-muted)">
                {n.label}
              </text>
            </g>
          ) : (
            <g key={n.id} className="engineering-node">
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={11}
                fill="var(--k-surface)"
                stroke={TINT[n.kind] ?? 'var(--k-line-strong)'}
                strokeWidth={2}
              />
              <text
                x={x + w / 2}
                y={y + h / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={18}
                fontWeight={600}
                fill="var(--k-ink)"
              >
                {n.label}
              </text>
            </g>
          ),
        )}
      </svg>
    </section>
  );
}
