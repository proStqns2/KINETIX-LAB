import { CATALOG, type CatalogEntry, N8N_TEMPLATES, TEMPLATES, type Workflow } from '@kinetix/agents-core';
import { cn } from '@kinetix/ui';
import { ICONS } from './kinds';

interface SidePanelProps {
  current: string;
  onOpen: (workflow: Workflow) => void;
  onAdd: (entry: CatalogEntry) => void;
}

const ROW =
  'flex min-h-10 w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-elevated';

export function SidePanel({ current, onOpen, onAdd }: SidePanelProps) {
  const list = (title: string, workflows: readonly Workflow[]) => (
    <section className="p-3">
      <h2 className="px-2.5 pb-1 font-semibold text-sm">{title}</h2>
      {workflows.map((w) => (
        <button
          key={w.id}
          type="button"
          aria-current={w.id === current}
          title={w.description}
          onClick={() => onOpen(w)}
          className={cn(ROW, w.id === current ? 'bg-elevated font-medium' : 'text-ink-muted')}
        >
          {w.name}
        </button>
      ))}
    </section>
  );
  return (
    <div className="divide-y divide-line">
      {list('Workflows exécutables', TEMPLATES)}
      <section className="p-3">
        <h2 className="px-2.5 pb-1 font-semibold text-sm">Ajouter un nœud</h2>
        {CATALOG.map((entry) => {
          const Icon = ICONS[entry.kind];
          return (
            <button
              key={entry.ref}
              type="button"
              title={entry.description}
              onClick={() => onAdd(entry)}
              className={cn(ROW, 'text-ink-muted hover:text-ink')}
            >
              <Icon size={16} aria-hidden="true" className="shrink-0" />
              {entry.label}
            </button>
          );
        })}
      </section>
      {list('Modèles n8n, à étudier', N8N_TEMPLATES)}
    </div>
  );
}
