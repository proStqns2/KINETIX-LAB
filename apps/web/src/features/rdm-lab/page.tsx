import { analyseBeam, BEAM_MATERIALS, BEAM_PRESETS } from '@kinetix/science-core/rdm';
import type { BeamSpec } from '@kinetix/science-core/schemas';
import { Badge, Button } from '@kinetix/ui';
import { useMemo, useState } from 'react';
import { useSearch } from '@/navigation';
import { scientific } from '@/shared/science/format';
import { NumberField } from '@/shared/science/number-field';
import { SvgPlot } from '@/shared/science/svg-plot';
import { LOAD_LABELS, Result, SECTION_LABELS, SUPPORT_LABELS } from './beam-controls';
import { BeamProfile } from './beam-profile';

export default function RdmLabPage() {
  const search = useSearch({ from: '/rdm-lab' });
  const initial = (BEAM_PRESETS.find((item) => item.id === search.beam) ?? BEAM_PRESETS[0])?.spec;
  if (!initial) throw new Error('Le catalogue de poutres est vide.');
  const [selectedId, setSelectedId] = useState<string>(
    BEAM_PRESETS.find((item) => item.id === search.beam)?.id ?? BEAM_PRESETS[0]?.id ?? '',
  );
  const [spec, setSpec] = useState<BeamSpec>(initial);
  const [notice, setNotice] = useState<string | null>(null);

  const analysis = useMemo(() => {
    try {
      return { result: analyseBeam(spec), error: null };
    } catch (cause) {
      return { result: null, error: cause instanceof Error ? cause.message : String(cause) };
    }
  }, [spec]);

  const update = (patch: Partial<BeamSpec>) => {
    setSpec((current) => ({ ...current, ...patch }));
    setNotice(null);
  };
  const choose = (id: string) => {
    const preset = BEAM_PRESETS.find((item) => item.id === id);
    if (!preset) {
      setNotice('Cette poutre n’existe pas dans le catalogue.');
      return;
    }
    setSelectedId(id);
    setSpec({ ...preset.spec });
    setNotice(`${preset.name} chargé.`);
  };

  const materialOptions = BEAM_MATERIALS;
  // Matériau courant déduit des valeurs de E et Re (pas de champ ajouté au schéma).
  const material =
    materialOptions.find((item) => item.young === spec.young && item.elasticLimit === spec.elasticLimit) ??
    materialOptions[0];

  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">Actif · calcul local déterministe</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">RDM Lab · poutres et flexion</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Modélisez une poutre d’Euler-Bernoulli, calculez le moment fléchissant, la flèche et la contrainte
          maximale. Chaque section et chaque charge est recalculée localement.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" asChild>
            <a href="/tp?tp=tp05">Ouvrir le TP05 · flexion d’une poutre</a>
          </Button>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside
          id="beam-parameters"
          aria-label="Paramètres de la poutre"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <label htmlFor="beam-preset" className="font-semibold text-sm">
            Poutre de référence
          </label>
          <select
            id="beam-preset"
            value={selectedId}
            onChange={(event) => choose(event.currentTarget.value)}
            className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {BEAM_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>

          <label htmlFor="beam-section" className="mt-5 font-semibold text-sm">
            Section
          </label>
          <select
            id="beam-section"
            value={spec.section}
            onChange={(event) => update({ section: event.currentTarget.value as BeamSpec['section'] })}
            className="mt-2 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {Object.entries(SECTION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <label htmlFor="beam-support" className="mt-5 font-semibold text-sm">
            Appui
          </label>
          <select
            id="beam-support"
            value={spec.support}
            onChange={(event) => update({ support: event.currentTarget.value as BeamSpec['support'] })}
            className="mt-2 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {Object.entries(SUPPORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <label htmlFor="beam-load" className="mt-5 font-semibold text-sm">
            Type de charge
          </label>
          <select
            id="beam-load"
            value={spec.load}
            onChange={(event) => update({ load: event.currentTarget.value as BeamSpec['load'] })}
            className="mt-2 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {Object.entries(LOAD_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <div className="mt-5 grid gap-4">
            <NumberField
              label="Longueur L"
              value={spec.length}
              min={0.01}
              onChange={(length) => update({ length })}
              unit="m"
            />
            <NumberField
              label="Module d’Young E"
              value={spec.young}
              min={1}
              onChange={(young) => update({ young })}
              unit="Pa"
            />
            <NumberField
              label="Limite élastique Re"
              value={spec.elasticLimit}
              min={1}
              onChange={(elasticLimit) => update({ elasticLimit })}
              unit="Pa"
            />
            {spec.section === 'rect' && (
              <>
                <NumberField
                  label="Largeur b"
                  value={spec.width ?? 0.05}
                  min={0.001}
                  onChange={(width) => update({ width })}
                  unit="m"
                />
                <NumberField
                  label="Hauteur h"
                  value={spec.height ?? 0.1}
                  min={0.001}
                  onChange={(height) => update({ height })}
                  unit="m"
                />
              </>
            )}
            {spec.section === 'circle' && (
              <NumberField
                label="Diamètre d"
                value={spec.diameter ?? 0.05}
                min={0.001}
                onChange={(diameter) => update({ diameter })}
                unit="m"
              />
            )}
            {spec.section === 'tube' && (
              <>
                <NumberField
                  label="Diamètre extérieur D"
                  value={spec.outerDiameter ?? 0.08}
                  min={0.001}
                  onChange={(outerDiameter) => update({ outerDiameter })}
                  unit="m"
                />
                <NumberField
                  label="Diamètre intérieur d"
                  value={spec.innerDiameter ?? 0.06}
                  min={0}
                  onChange={(innerDiameter) => update({ innerDiameter })}
                  unit="m"
                />
              </>
            )}
            {spec.section === 'i-beam' && (
              <>
                <NumberField
                  label="Largeur de semelle B"
                  value={spec.flangeWidth ?? 0.1}
                  min={0.001}
                  onChange={(flangeWidth) => update({ flangeWidth })}
                  unit="m"
                />
                <NumberField
                  label="Épaisseur de semelle tf"
                  value={spec.flangeThickness ?? 0.01}
                  min={0.001}
                  onChange={(flangeThickness) => update({ flangeThickness })}
                  unit="m"
                />
                <NumberField
                  label="Épaisseur d’âme tw"
                  value={spec.webThickness ?? 0.006}
                  min={0.001}
                  onChange={(webThickness) => update({ webThickness })}
                  unit="m"
                />
                <NumberField
                  label="Hauteur h"
                  value={spec.height ?? 0.2}
                  min={0.001}
                  onChange={(height) => update({ height })}
                  unit="m"
                />
              </>
            )}
            <NumberField
              label={spec.load === 'point' ? 'Charge F' : 'Charge q'}
              value={spec.loadValue}
              min={0}
              onChange={(loadValue) => update({ loadValue })}
              unit={spec.load === 'point' ? 'N' : 'N/m'}
            />
          </div>

          <label htmlFor="beam-material" className="mt-5 font-semibold text-sm">
            Matériau
          </label>
          <select
            id="beam-material"
            defaultValue={material?.id}
            onChange={(event) => {
              const found = materialOptions.find((item) => item.id === event.currentTarget.value);
              if (!found) return;
              update({ young: found.young, elasticLimit: found.elasticLimit });
              setNotice(
                `${found.name} : E = ${found.young.toExponential(3)} Pa, Re = ${found.elasticLimit.toExponential(3)} Pa.`,
              );
            }}
            className="mt-2 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-sm text-ink"
          >
            {materialOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <Button size="sm" variant="ghost" className="mt-5" onClick={() => choose(selectedId)}>
            Réinitialiser le preset
          </Button>
          {notice && (
            <p role="status" className="mt-3 text-sm text-ok">
              {notice}
            </p>
          )}
        </aside>

        <main className="min-w-0 p-4 sm:p-6" aria-live="polite">
          {analysis.error && (
            <p role="alert" className="rounded-md border border-danger p-3 text-danger text-sm">
              {analysis.error}
            </p>
          )}
          {!analysis.result && !analysis.error && <p role="status">Calcul de la poutre…</p>}
          {analysis.result && (
            <>
              <BeamProfile analysis={analysis.result} />
              <section aria-labelledby="beam-results-title" className="mt-6">
                <h2 id="beam-results-title" className="font-semibold text-xl">
                  Résultats de la flexion
                </h2>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Result
                    label="Moment maximal Mmax"
                    value={scientific(analysis.result.maxMoment)}
                    unit="N·m"
                  />
                  <Result
                    label="Contrainte maximale σmax"
                    value={scientific(analysis.result.maxStress / 1e6)}
                    unit="MPa"
                  />
                  <Result
                    label="Flèche maximale vmax"
                    value={scientific(analysis.result.maxDeflection)}
                    unit="m"
                  />
                  <Result
                    label="Sécurité élastique"
                    value={
                      analysis.result.safetyFactor === null ? '∞' : analysis.result.safetyFactor.toFixed(3)
                    }
                  />
                </dl>
              </section>

              <section aria-labelledby="beam-curves-title" className="mt-6">
                <h2 id="beam-curves-title" className="font-semibold text-lg">
                  Courbe de flèche et de moment
                </h2>
                <div className="mt-3 grid gap-4 xl:grid-cols-2">
                  <SvgPlot
                    ariaLabel="Flèche le long de la poutre"
                    xLabel="Abscisse x (m)"
                    yLabel="Flèche v(x) (m)"
                    series={[
                      {
                        label: 'Flèche',
                        color: '#38bdf8',
                        points: analysis.result.samples.map((sample) => ({
                          x: sample.x,
                          y: sample.deflection,
                        })),
                      },
                    ]}
                  />
                  <SvgPlot
                    ariaLabel="Moment fléchissant le long de la poutre"
                    xLabel="Abscisse x (m)"
                    yLabel="Moment M(x) (N·m)"
                    series={[
                      {
                        label: 'Moment',
                        color: '#f59e0b',
                        points: analysis.result.samples.map((sample) => ({
                          x: sample.x,
                          y: sample.moment,
                        })),
                      },
                    ]}
                  />
                </div>
              </section>

              <section aria-labelledby="beam-steps-title" className="mt-6">
                <h2 id="beam-steps-title" className="font-semibold text-lg">
                  Étapes de calcul
                </h2>
                <details className="mt-3 rounded-md border border-line bg-sunken p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    Afficher les étapes de calcul
                  </summary>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 font-mono text-xs tnum">
                    {analysis.result.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </details>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
