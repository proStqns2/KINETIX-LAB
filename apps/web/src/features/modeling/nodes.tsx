import { cn } from '@kinetix/ui';
import { Handle, type NodeProps, Position } from '@xyflow/react';
import { memo } from 'react';
import { type ModelingFlowNode, NODE_LABELS } from './graph';

const ModelingNode = memo(function ModelingNode({ data, selected }: NodeProps<ModelingFlowNode>) {
  const { node, invalid } = data;
  return (
    <div
      className={cn(
        'relative flex min-h-16 w-44 flex-col justify-center rounded-lg border bg-surface px-3 py-2 shadow-sm',
        invalid ? 'border-danger' : 'border-line-strong',
        selected && 'ring-2 ring-accent',
      )}
      data-node-kind={node.kind}
    >
      <Handle type="target" position={Position.Left} aria-label={`Entrée de ${node.name}`} />
      <span className="truncate font-semibold text-ink text-sm" title={node.name}>
        {node.name}
      </span>
      <span className="mt-0.5 truncate text-ink-muted text-xs">{NODE_LABELS[node.kind]}</span>
      {node.text && <span className="mt-1 line-clamp-2 text-ink-muted text-xs">{node.text}</span>}
      <Handle type="source" position={Position.Right} aria-label={`Sortie de ${node.name}`} />
    </div>
  );
});

export const NODE_TYPES = { modeling: ModelingNode };
