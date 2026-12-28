import type { Measurement, ReportInput } from '@kinetix/science-core/reports';
import { relativeError } from '@kinetix/science-core/reports';
import {
  TP_DEFINITIONS,
  type TpDefinition,
  type TpId,
  theoryFor,
  tpDefinition,
} from '@kinetix/science-core/tp';
import { Badge, Button } from '@kinetix/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { percent } from '@/shared/science/format';
import { useProject } from '@/store/project';
import { ReportExportButtons, ReportPreview } from './report-export';

function firstDefinition(): TpDefinition {
  const first = TP_DEFINITIONS[0];
  if (!first) throw new Error('La bibliothèque de TP est vide.');
  return first;
}

export function TpWorkbench({ initialId }: { initialId?: string }) {
  const tp = useProject((state) => state.project.models.tp);
  const setTp = useProject((state) => state.setTp);
  const requested = initialId ? tpDefinition(initialId) : undefined;
  const [selectedId, setSelectedId] = useState<TpId>(() => requested?.id ?? tp.id);
  const selected = tpDefinition(selectedId) ?? firstDefinition();
  const theory = useMemo(() => theoryFor(selected.id), [selected.id]);
  const entry =
    tp.entries?.[selected.id] ??
    (tp.id === selected.id
      ? { measurement: tp.measurement, conclusion: tp.conclusion }
      : { measurement: null, conclusion: '' });
  const measurement = entry.measurement;
  const conclusion = entry.conclusion;
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const requestedHandled = useRef<string | null>(null);
  const measured =
    measurement !== null && Number.isFinite(measurement) && measurement >= 0 ? measurement : null;
  const hasMeasurement = measured !== null;

  useEffect(() => {
    if (!requested || requestedHandled.current === requested.id) return;
    requestedHandled.current = requested.id;
    setSelectedId(requested.id);
    if (tp.id !== requested.id) {
      const saved = tp.entries?.[requested.id];
      setTp({
        id: requested.id,
        measurement: saved?.measurement ?? null,
        conclusion: saved?.conclusion ?? '',
      });
    }
  }, [requested, tp.id, tp.entries, setTp]);
  const errorRelative = measured === null ? null : relativeError(theory.value, measured);
  const measurements = useMemo<Measurement[]>(() => {
    if (measured === null) return [];
    return [
      { id: theory.id, label: theory.label, unit: theory.unit, theory: theory.value, measurement: measured },
    ];
  }, [measured, theory]);
  const reportInput = useMemo<ReportInput>(
    () => ({
      title: selected.title,
      objective: selected.objective,
      protocol: selected.protocol,
      measurements,
      conclusion,
    }),
    [selected, measurements, conclusion],
  );
  const canExport = hasMeasurement && conclusion.trim().length > 0;

  const choose = (id: string) => {
    const next = tpDefinition(id);
    if (!next) return;
    const saved = tp.entries?.[next.id];
    setSelectedId(next.id);
    setTp({ id: next.id, measurement: saved?.measurement ?? null, conclusion: saved?.conclusion ?? '' });
    setAnswer(null);
    setChecked(false);
  };
  const updateEntry = (patch: { measurement?: number | null; conclusion?: string }) => {
    const nextEntry = { ...entry, ...patch };
    setTp({
      id: selected.id,
      measurement: nextEntry.measurement,
      conclusion: nextEntry.conclusion,
      entries: { ...tp.entries, [selected.id]: nextEntry },
    });
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,0.8fr)]">
        <section aria-labelledby="tp-objective-title" className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ok">TP prêt à lancer</Badge>
            <Badge tone="neutral">{selected.level}</Badge>
            <Badge tone="neutral">{selected.discipline}</Badge>
          </div>
          <h2 id="tp-objective-title" className="mt-3 font-semibold text-2xl">
            {selected.title}
          </h2>
          <p className="mt-2 max-w-3xl text-ink-muted">{selected.objective}</p>
          <div className="mt-4 max-w-sm">
            <label htmlFor="tp-choice" className="font-semibold text-sm">
              Bibliothèque TP01–TP06
            </label>
            <select
              id="tp-choice"
              value={selected.id}
              onChange={(event) => choose(event.currentTarget.value)}
              className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
            >
              {TP_DEFINITIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-5 rounded-md border border-line bg-sunken p-4">
            <h3 className="font-semibold">Protocole lié au laboratoire</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
              {selected.protocol.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Button size="sm" variant="ghost" className="mt-4" asChild>
              <a href={selected.labPath}>Ouvrir {selected.labPath}</a>
            </Button>
          </div>
          <div className="mt-5 rounded-md border border-line p-4">
            <h3 className="font-semibold">Mini-QCM corrigé</h3>
            <p className="mt-2 text-sm">{selected.quiz.question}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {selected.quiz.options.map((option, index) => (
                <Button
                  key={option}
                  size="sm"
                  variant={answer === index ? 'primary' : 'ghost'}
                  aria-pressed={answer === index}
                  onClick={() => {
                    setAnswer(index);
                    setChecked(false);
                  }}
                >
                  {option}
                </Button>
              ))}
            </div>
            <Button size="sm" className="mt-3" disabled={answer === null} onClick={() => setChecked(true)}>
              Vérifier ma réponse
            </Button>
            {checked && (
              <div
                role="status"
                className={`mt-3 rounded-md border p-3 text-sm ${answer === selected.quiz.correctIndex ? 'border-ok text-ok' : 'border-warn text-warn'}`}
              >
                <p>
                  <strong>
                    {answer === selected.quiz.correctIndex ? 'Bonne réponse.' : 'Réponse à revoir.'}
                  </strong>{' '}
                  La bonne réponse est « {selected.quiz.options[selected.quiz.correctIndex]} ».
                </p>
                <p className="mt-1">{selected.quiz.explanation}</p>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="tp-measurement-title" className="min-w-0">
          <h3 id="tp-measurement-title" className="font-semibold text-lg">
            Théorie / mesure
          </h3>
          <div className="mt-3 rounded-md border border-line bg-sunken p-4">
            <p className="text-ink-muted text-sm">{theory.label}</p>
            <p className="mt-1 font-mono text-2xl tnum">
              {theory.value.toPrecision(8)}
              {theory.unit ? ` ${theory.unit}` : ''}
            </p>
            <p className="mt-1 text-ink-muted text-xs">
              Valeur théorique calculée par le modèle du laboratoire.
            </p>
          </div>
          <div className="mt-4">
            <label htmlFor="tp-measurement" className="font-semibold text-sm">
              Votre mesure {theory.unit ? `(${theory.unit})` : ''}
            </label>
            <input
              id="tp-measurement"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={measurement ?? ''}
              onChange={(event) => {
                const value = event.currentTarget.value;
                const parsed = value === '' ? null : Number(value);
                updateEntry({
                  measurement: parsed !== null && Number.isFinite(parsed) && parsed >= 0 ? parsed : null,
                });
              }}
              placeholder="Saisir la mesure expérimentale"
              className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 font-mono text-sm tnum text-ink outline-none focus:border-accent"
            />
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-line p-3">
              <dt className="text-ink-muted text-xs">Erreur relative</dt>
              <dd className="mt-1 font-mono text-lg tnum">
                {errorRelative === null ? 'N/A — mesure manquante ou théorie nulle' : percent(errorRelative)}
              </dd>
            </div>
            <div className="rounded-md border border-line p-3">
              <dt className="text-ink-muted text-xs">Statut</dt>
              <dd className="mt-1 text-sm">
                {hasMeasurement ? 'Mesure enregistrée' : 'En attente de mesure'}
              </dd>
            </div>
          </dl>
          <div className="mt-4">
            <label htmlFor="tp-conclusion" className="font-semibold text-sm">
              Conclusion du compte rendu
            </label>
            <textarea
              id="tp-conclusion"
              value={conclusion}
              onChange={(event) => updateEntry({ conclusion: event.currentTarget.value })}
              rows={4}
              placeholder="Interprétez l’écart et concluez sur la validation."
              className="mt-2 w-full rounded-md border border-line-strong bg-sunken p-3 text-sm text-ink outline-none focus:border-accent"
            />
          </div>
          <ReportExportButtons input={reportInput} disabled={!canExport} />
        </section>
      </div>
      <ReportPreview input={reportInput} />
    </div>
  );
}
