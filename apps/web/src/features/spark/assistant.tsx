import { Badge } from '@kinetix/ui';
import { lazy, Suspense } from 'react';
import { PromptForm } from '@/shared/mechanism/prompt';
import { useLab } from '@/store/lab';

const Verdict = lazy(() =>
  import('@/shared/mechanism/verdict').then((module) => ({ default: module.Verdict })),
);

/** La saisie et le compte rendu partagent le même store que le schéma et les exports. */
export function SparkAssistant() {
  const outcome = useLab((state) => state.outcome);

  return (
    <section aria-labelledby="spark-assistant-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="spark-assistant-title" className="font-semibold text-lg">
            Assistant de génération
          </h2>
          <p className="mt-1 text-ink-muted text-sm">
            Décrivez votre système : le schéma et les résultats se recalculent ici.
          </p>
        </div>
        <Badge tone="ok">Local d’abord</Badge>
      </div>
      <PromptForm label="Décrivez un mécanisme, ou modifiez celui affiché" />
      <div className="border-line border-t pt-3" aria-live="polite">
        {outcome && (
          <p className="mb-2 text-ink-muted text-xs">
            Dernier énoncé : <span className="text-ink">{outcome.input}</span>
          </p>
        )}
        <Suspense
          fallback={
            <p role="status" className="text-ink-muted text-sm">
              Chargement du compte rendu…
            </p>
          }
        >
          <Verdict />
        </Suspense>
      </div>
    </section>
  );
}
