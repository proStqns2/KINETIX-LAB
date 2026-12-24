import type { NodeKind, Slot } from '@kinetix/agents-core';
import { cn } from '@kinetix/ui';
import { Handle, type NodeProps, Position } from '@xyflow/react';
import { Check, CircleAlert, LoaderCircle } from 'lucide-react';
import type { FlowNode, NodeStatus } from './graph';
import { ICONS, kindLabel } from './kinds';

const TINT: Record<NodeKind, string> = {
  trigger: 'text-warn',
  agent: 'text-accent-ink',
  model: 'text-spark',
  memory: 'text-spark',
  tool: 'text-spark',
  condition: 'text-warn',
  output: 'text-ok',
  external: 'text-ink-muted',
};
const BORDER: Record<NodeStatus, string> = {
  idle: 'border-line-strong',
  running: 'border-accent',
  success: 'border-ok',
  error: 'border-danger',
  skipped: 'border-line border-dashed',
};
const SLOTS: { slot: Slot; label: string; left: string }[] = [
  { slot: 'model', label: 'Modèle', left: '20%' },
  { slot: 'memory', label: 'Mémoire', left: '50%' },
  { slot: 'tool', label: 'Outils', left: '80%' },
];

function StatusIcon({ status }: { status: NodeStatus }) {
  if (status === 'running')
    return <LoaderCircle size={16} aria-label="En cours" className="animate-spin text-accent-ink" />;
  if (status === 'success') return <Check size={16} aria-label="Réussi" className="text-ok" />;
  if (status === 'error') return <CircleAlert size={16} aria-label="En erreur" className="text-danger" />;
  return null;
}

function Step({ data, selected }: NodeProps<FlowNode>) {
  const { node, status, missing } = data;
  const Icon = ICONS[node.kind];
  const wide = node.kind === 'agent';
  return (
    <div
      className={cn(
        'relative flex items-center gap-2.5 rounded-lg border bg-surface px-3',
        wide ? 'h-[4.5rem] w-52' : 'h-14 w-40',
        BORDER[status],
        selected && 'ring-2 ring-accent',
      )}
    >
      <Icon size={wide ? 24 : 19} aria-hidden="true" className={cn('shrink-0', TINT[node.kind])} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-base text-ink leading-tight" title={node.label}>
          {node.label}
        </p>
        <p className="truncate text-ink-muted text-sm">{node.config.type ?? kindLabel(node.kind)}</p>
      </div>
      <StatusIcon status={status} />
      {node.kind !== 'trigger' && <Handle id="main" type="target" position={Position.Left} />}
      {node.kind === 'condition' ? (
        (['true', 'false'] as const).map((branch, i) => (
          <Handle
            key={branch}
            id={branch}
            type="source"
            position={Position.Right}
            style={{ top: i ? '25%' : '75%' }}
          >
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 bg-surface text-ink-muted text-sm">
              {i ? 'non' : 'oui'}
            </span>
          </Handle>
        ))
      ) : node.kind === 'output' ? null : (
        <Handle id="main" type="source" position={Position.Right} />
      )}
      {wide &&
        SLOTS.map(({ slot, label, left }) => (
          <Handle
            key={slot}
            id={slot}
            type="target"
            position={Position.Bottom}
            style={{ left }}
            data-missing={missing.includes(slot) || undefined}
          >
            <span
              className={cn(
                'pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-surface px-0.5 text-sm',
                missing.includes(slot) ? 'text-danger' : 'text-ink-muted',
              )}
            >
              {label}
            </span>
          </Handle>
        ))}
    </div>
  );
}

function Resource({ data, selected }: NodeProps<FlowNode>) {
  const { node, status } = data;
  const Icon = ICONS[node.kind];
  return (
    <div className="flex w-32 flex-col items-center">
      <div
        className={cn(
          'relative grid size-14 place-items-center rounded-full border bg-surface',
          BORDER[status],
          selected && 'ring-2 ring-accent',
        )}
      >
        <Icon size={20} aria-hidden="true" className={TINT[node.kind]} />
        <Handle id="resource" type="source" position={Position.Top} />
      </div>
      <p className="mt-1.5 text-center font-medium text-ink text-sm leading-tight">{node.label}</p>
    </div>
  );
}

export const NODE_TYPES = { step: Step, resource: Resource };
