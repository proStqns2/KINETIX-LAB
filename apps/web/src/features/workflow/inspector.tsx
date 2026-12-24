import type { StepResult, Workflow, WorkflowNode } from '@kinetix/agents-core';
import { Badge, Button, type Tone } from '@kinetix/ui';
import { X } from 'lucide-react';
import { formatMs } from '@/lib/format';
import { describeNode, ICONS, kindLabel } from './kinds';

const STATUS: Record<StepResult['status'], [string, Tone]> = {
  success: ['Réussi', 'ok'],
  error: ['Erreur', 'danger'],
  skipped: ['Non exécuté', 'neutral'],
};

interface InspectorProps {
  node: WorkflowNode;
  steps: StepResult[];
  onClose: () => void;
}

export function Inspector({ node, steps, onClose }: InspectorProps) {
  const Icon = ICONS[node.kind];
  const step = steps.find((s) => s.nodeId === node.id);
  const usedBy = steps.filter((s) => s.used.includes(node.id)).map((s) => s.label);
  return (
    <div className="p-4">
      <div className="flex items-center gap-2 text-ink-muted text-sm">
        <Icon size={16} aria-hidden="true" />
        {kindLabel(node.kind)}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Fermer l'inspecteur"
          className="-my-2 -mr-2 ml-auto"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </Button>
      </div>
      <h2 className="mt-1 font-semibold text-lg">{node.label}</h2>
      <p className="mt-1 text-ink-muted text-sm">{describeNode(node.ref)}</p>
      {usedBy.length > 0 && (
        <p className="mt-3 text-sm">Utilisé par {usedBy.join(', ')} à la dernière exécution.</p>
      )}
      {step && (
        <div className="mt-5 border-line border-t pt-4">
          <div className="flex items-center justify-between">
            <Badge tone={STATUS[step.status][1]}>{STATUS[step.status][0]}</Badge>
            {step.status !== 'skipped' && (
              <span className="font-mono text-ink-muted text-xs tnum">{formatMs(step.ms)}</span>
            )}
          </div>
          <p className="mt-3 text-sm">{step.summary}</p>
          {step.data !== null && (
            <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-sunken p-3 font-mono text-xs leading-relaxed">
              {JSON.stringify(step.data, null, 2)}
            </pre>
          )}
        </div>
      )}
      {!step && usedBy.length === 0 && (
        <p className="mt-5 border-line border-t pt-4 text-ink-muted text-sm">
          Exécutez le workflow pour voir ses données.
        </p>
      )}
    </div>
  );
}

/** Rôle du workflow et, pour une structure reprise d'un tiers, son crédit. */
export function About({ workflow: { description, credit } }: { workflow: Workflow }) {
  return (
    <p className="order-last basis-full pb-1 text-ink-muted text-sm">
      {description}{' '}
      {credit ? (
        <>
          Structure reprise de{' '}
          <a href={credit.source} className="text-accent-ink underline underline-offset-4">
            {credit.author}
          </a>
          , licence {credit.license}. Paramètres et identifiants retirés, disposition conservée.
        </>
      ) : (
        'Sélectionnez un nœud pour lire ses données ; tirez un port vers un autre pour câbler, Suppr pour effacer.'
      )}
    </p>
  );
}
