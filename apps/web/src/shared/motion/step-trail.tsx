import { cn } from '@kinetix/ui';
import { formatDuration, type PhaseRecord, type StatDelta } from './pipeline';

const STATUS_LABEL: Record<PhaseRecord['status'], string> = {
  pending: 'en attente',
  running: 'en cours',
  done: 'terminé',
  failed: 'échec',
};

/**
 * Fil des étapes d'un calcul d'atelier. Les durées affichées viennent du
 * chronométrage réel de l'exécution, pas d'une animation décorative.
 */
export function StepTrail({
  phases,
  totalMs,
  label = 'Étapes du calcul',
  className,
}: {
  phases: PhaseRecord[];
  totalMs?: number | null;
  label?: string;
  className?: string;
}) {
  if (phases.length === 0) return null;
  return (
    <ol aria-label={label} data-testid="step-trail" className={cn('k-trail', className)}>
      {phases.map((phase) => (
        <li key={phase.id} data-status={phase.status} className="k-trail-step">
          <span className="k-trail-dot" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block truncate text-ink text-xs">{phase.label}</span>
            <span className="font-mono text-[11px] text-ink-muted" data-testid="step-trail-status">
              {phase.status === 'done' ? formatDuration(phase.ms) : STATUS_LABEL[phase.status]}
            </span>
          </span>
        </li>
      ))}
      {typeof totalMs === 'number' && (
        <li className="k-trail-total font-mono text-[11px] text-ink-muted">
          total <strong className="text-ink">{formatDuration(totalMs)}</strong>
        </li>
      )}
    </ol>
  );
}

/** Écart entre deux exécutions : +2 pièces, −382 sommets, =. */
export function DeltaChip({ delta, className }: { delta: StatDelta | null; className?: string }) {
  if (!delta) return null;
  return (
    <span
      data-tone={delta.tone}
      className={cn('k-delta font-mono text-[11px]', className)}
      title={`Écart avec l’exécution précédente : ${delta.label}`}
    >
      {delta.label}
    </span>
  );
}
