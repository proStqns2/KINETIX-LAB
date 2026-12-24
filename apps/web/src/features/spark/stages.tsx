import { formatMs } from '@/lib/format';
import { useLab } from '@/store/lab';

/** Déroulé du dernier calcul, avec les durées mesurées dans ce navigateur. */
export function Stages() {
  const outcome = useLab((s) => s.outcome);
  if (outcome?.kind !== 'local') return null;
  const total = outcome.stages.reduce((sum, s) => sum + s.ms, 0);
  return (
    <div className="px-4 py-3">
      <h2 className="font-semibold">Déroulé du calcul</h2>
      <ol className="mt-1.5 text-sm">
        {outcome.stages.map((s) => (
          <li key={s.name} className="py-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className={s.status === 'failed' ? 'font-medium text-warn' : 'font-medium'}>
                {s.name}
              </span>
              <span className="font-mono text-ink-muted text-xs tnum">{formatMs(s.ms)}</span>
            </div>
            <p className="text-ink-muted">{s.detail}</p>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-ink-muted text-sm">Total : {formatMs(total)}, moteur local, sans réseau.</p>
    </div>
  );
}
