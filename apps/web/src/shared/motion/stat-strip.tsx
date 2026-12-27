import { cn } from '@kinetix/ui';
import { AnimatedNumber } from './animated-number';
import type { StatDelta } from './pipeline';
import { DeltaChip } from './step-trail';

interface StatBase {
  id: string;
  label: string;
  delta?: StatDelta | null;
}

/** Soit une valeur numérique animée, soit un texte déjà formaté (durée, ratio). */
export type StatItem =
  | (StatBase & { value: number; unit?: string; decimals?: number; text?: never })
  | (StatBase & { text: string; value?: never; unit?: never; decimals?: never });

/**
 * Bandeau de mesures d'atelier : chaque valeur est animée jusqu'à la valeur
 * exacte, chaque écart est calculé entre deux exécutions réelles.
 */
export function StatStrip({
  items,
  label = 'Mesures de la dernière exécution',
  className,
}: {
  items: StatItem[];
  label?: string;
  className?: string;
}) {
  return (
    <dl aria-label={label} className={cn('k-stat-strip', className)}>
      {items.map((item) => (
        <div key={item.id} className="k-stat" data-testid={`stat-${item.id}`}>
          <dt className="k-stat-label">{item.label}</dt>
          <dd className="k-stat-value">
            {item.text !== undefined ? (
              <span className="font-mono">{item.text}</span>
            ) : (
              <AnimatedNumber value={item.value} decimals={item.decimals ?? 0} unit={item.unit} />
            )}
            <DeltaChip delta={item.delta ?? null} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
