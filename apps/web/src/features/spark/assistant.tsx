import { Badge, Button, Lamp } from '@kinetix/ui';
import { lazy, Suspense, useState } from 'react';
import { useNavigate } from '@/navigation';
import { cadModelFromSpec } from '@/shared/cad/mechanism';
import { useCad } from '@/shared/cad/store';
import { PromptForm } from '@/shared/mechanism/prompt';
import { describeHealth, useHealth } from '@/store/health';
import { useLab } from '@/store/lab';

const Verdict = lazy(() =>
  import('@/shared/mechanism/verdict').then((module) => ({ default: module.Verdict })),
);

/** La saisie et le compte rendu partagent le même store que le schéma et les exports. */
export function SparkAssistant() {
  const outcome = useLab((state) => state.outcome);
  const setModel = useCad((state) => state.setModel);
  const notify = useLab((state) => state.notify);
  const navigate = useNavigate({ from: '/spark' });
  const [generating, setGenerating] = useState(false);
  const health = useHealth();
  const [healthLabel, healthTone] = describeHealth(health);

  // L'IA est nécessaire pour produire un spec et afficher le bouton « Générer la CAO 3D ».
  const aiReady = health.kind === 'ready' && health.health.state !== 'not_configured';
  const aiSpec = outcome?.kind === 'ai' && outcome.response.ok ? outcome.response.spec : null;

  const generateCad = () => {
    if (!aiSpec || generating) return;
    setGenerating(true);
    try {
      // Le modèle CAO est calculé à partir du spec, pas simulé : chaque solide devient une primitive.
      const model = cadModelFromSpec(aiSpec);
      setModel(model);
      void navigate({ to: '/cad-3d' });
      notify(`CAO 3D générée : ${model.parts.length} pièces calculées.`, 'ok');
    } catch (cause) {
      notify(`Génération CAO refusée : ${cause instanceof Error ? cause.message : String(cause)}`, 'danger');
    } finally {
      setGenerating(false);
    }
  };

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
        <div className="flex items-center gap-2">
          <Lamp tone={healthTone} />
          <Badge tone={healthTone}>{healthLabel}</Badge>
        </div>
      </div>
      {!aiReady && health.kind === 'ready' && (
        <p
          role="status"
          className="rounded-md border border-line bg-sunken/60 px-3 py-2 text-xs text-ink-muted"
        >
          L’IA serveur est désactivée : seule la bibliothèque locale répond. Le bouton « Générer la CAO 3D »
          apparaît dès que l’IA est opérationnelle.
        </p>
      )}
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
        {aiSpec && (
          <div className="mt-3">
            <Button size="sm" variant="primary" onClick={generateCad} disabled={generating}>
              {generating ? 'Génération CAO…' : 'Générer la CAO 3D'}
            </Button>
            <p className="mt-1.5 text-ink-muted text-xs">
              Le modèle proposé par l’IA est traduit en solides 3D calculés, puis ouvert dans la CAO.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
