import type { ThermalLayer, ThermalSpec } from '@kinetix/science-core/schemas';
import { analyseThermique, DEFAULT_LAYERS, THERMAL_MATERIALS } from '@kinetix/science-core/thermal';
import { Badge, Button } from '@kinetix/ui';
import { useMemo, useState } from 'react';
import { MEDIA } from '@/lib/media';
import { scientific } from '@/shared/science/format';
import { NumberField } from '@/shared/science/number-field';
import { PageBackdrop } from '@/shared/page-backdrop';
import { ThermalProfile } from './thermal-profile';

function Result({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-3">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-1 font-mono text-sm tnum">
        {value}
        {unit && <span className="ml-1 text-ink-muted">{unit}</span>}
      </dd>
    </div>
  );
}

const DEFAULT_SPEC: ThermalSpec = {
  surface: 20,
  insideTemp: 20,
  outsideTemp: -5,
  insideExchange: 8,
  outsideExchange: 25,
  layers: [
    { material: 'polystyrene', conductivity: 0.033, thickness: 0.08, label: 'PSE' },
    { material: 'brick', conductivity: 0.72, thickness: 0.2, label: 'Brique' },
  ],
};

export default function ThermalLabPage() {
  const [spec, setSpec] = useState<ThermalSpec>(DEFAULT_SPEC);
  const [notice, setNotice] = useState<string | null>(null);

  const analysis = useMemo(() => {
    try {
      return { result: analyseThermique(spec), error: null };
    } catch (cause) {
      return { result: null, error: cause instanceof Error ? cause.message : String(cause) };
    }
  }, [spec]);

  const update = (patch: Partial<ThermalSpec>) => {
    setSpec((current) => ({ ...current, ...patch }));
    setNotice(null);
  };
  const updateLayer = (index: number, patch: Partial<ThermalLayer>) => {
    setSpec((current) => ({
      ...current,
      layers: current.layers.map((layer, position) => (position === index ? { ...layer, ...patch } : layer)),
    }));
    setNotice(null);
  };
  const addLayer = () => {
    if (spec.layers.length >= 4) {
      setNotice('Quatre couches maximum dans la paroi.');
      return;
    }
    const next: ThermalLayer = {
      material: 'concrete',
      conductivity: 1.7,
      thickness: 0.1,
      label: `Couche ${spec.layers.length + 1}`,
    };
    setSpec((current) => ({ ...current, layers: [...current.layers, next] }));
    setNotice('Couche ajoutée.');
  };
  const removeLayer = (index: number) => {
    setSpec((current) => ({
      ...current,
      layers: current.layers.filter((_, position) => position !== index),
    }));
    setNotice(null);
  };
  const pickMaterial = (index: number, materialId: string) => {
    const material = THERMAL_MATERIALS.find((item) => item.id === materialId);
    if (!material) return;
    updateLayer(index, { material: material.id, conductivity: material.conductivity });
    setNotice(`${material.name} : λ = ${material.conductivity} W/(m·K).`);
  };

  return (
    <div className="engineering-surface relative isolate flex flex-1 flex-col">
      <PageBackdrop image={MEDIA.thermalBackground} priority />
      <div className="relative z-10 flex flex-col">
        <header className="border-line border-b px-4 py-5 sm:px-6">
        <Badge tone="ok">Actif · calcul local déterministe</Badge>
        <h1 className="mt-3 font-bold font-wide text-3xl">Thermal Lab · conduction paroi</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Composez une paroi multicouche et calculez sa résistance thermique, sa conductance, le flux de
          chaleur et la courbe de température. Lois de Fourier et de Newton, recalculées localement.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" asChild>
            <a href="/tp?tp=tp06">Ouvrir le TP06 · conduction d’une paroi</a>
          </Button>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside
          id="thermal-parameters"
          aria-label="Paramètres de la paroi"
          className="border-line border-b p-4 lg:border-r lg:border-b-0"
        >
          <div className="grid gap-4">
            <NumberField
              label="Surface S"
              value={spec.surface}
              min={0.1}
              onChange={(surface) => update({ surface })}
              unit="m²"
            />
            <NumberField
              label="Température intérieure"
              value={spec.insideTemp}
              onChange={(insideTemp) => update({ insideTemp })}
              unit="°C"
            />
            <NumberField
              label="Température extérieure"
              value={spec.outsideTemp}
              onChange={(outsideTemp) => update({ outsideTemp })}
              unit="°C"
            />
            <NumberField
              label="Coefficient intérieur hᵢ"
              value={spec.insideExchange}
              min={0.1}
              onChange={(insideExchange) => update({ insideExchange })}
              unit="W/(m²·K)"
            />
            <NumberField
              label="Coefficient extérieur hₑ"
              value={spec.outsideExchange}
              min={0.1}
              onChange={(outsideExchange) => update({ outsideExchange })}
              unit="W/(m²·K)"
            />
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm">Paroi (intérieur → extérieur)</h2>
              <Button size="sm" variant="ghost" onClick={addLayer} disabled={spec.layers.length >= 4}>
                Ajouter une couche
              </Button>
            </div>
            <div className="mt-3 space-y-3">
              {spec.layers.map((layer, index) => (
                <div key={layer.label} className="rounded-md border border-line bg-sunken p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">Couche {index + 1}</span>
                    {spec.layers.length > 1 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeLayer(index)}
                        aria-label={`Supprimer la couche ${index + 1}`}
                      >
                        Retirer
                      </Button>
                    )}
                  </div>
                  <label htmlFor={`layer-material-${index}`} className="mt-2 block text-xs text-ink-muted">
                    Matériau
                  </label>
                  <select
                    id={`layer-material-${index}`}
                    value={layer.material}
                    onChange={(event) => pickMaterial(index, event.currentTarget.value)}
                    className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-2 text-sm text-ink"
                  >
                    {THERMAL_MATERIALS.map((material) => (
                      <option key={material.id} value={material.id}>
                        {material.name} (λ = {material.conductivity} W/(m·K))
                      </option>
                    ))}
                  </select>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <NumberField
                      label="Épaisseur e"
                      value={layer.thickness}
                      min={0.001}
                      onChange={(thickness) => updateLayer(index, { thickness })}
                      unit="m"
                    />
                    <NumberField
                      label="Conductivité λ"
                      value={layer.conductivity}
                      min={0.0001}
                      onChange={(conductivity) => updateLayer(index, { conductivity })}
                      unit="W/(m·K)"
                    />
                  </div>
                  <label htmlFor={`layer-label-${index}`} className="mt-2 block text-xs text-ink-muted">
                    Nom
                  </label>
                  <input
                    id={`layer-label-${index}`}
                    value={layer.label}
                    onChange={(event) => updateLayer(index, { label: event.currentTarget.value })}
                    className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-2 text-sm text-ink"
                  />
                </div>
              ))}
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="mt-4"
              onClick={() => {
                setSpec((current) => ({ ...current, layers: [...DEFAULT_LAYERS] }));
                setNotice('Paroi reinitialisée : béton.');
              }}
            >
              Réinitialiser la paroi
            </Button>
            {notice && (
              <p role="status" className="mt-3 text-sm text-ok">
                {notice}
              </p>
            )}
          </div>
        </aside>

        <main className="min-w-0 p-4 sm:p-6" aria-live="polite">
          {analysis.error && (
            <p role="alert" className="rounded-md border border-danger p-3 text-danger text-sm">
              {analysis.error}
            </p>
          )}
          {!analysis.result && !analysis.error && <p role="status">Calcul de la paroi…</p>}
          {analysis.result && (
            <>
              <ThermalProfile analysis={analysis.result} />
              <section aria-labelledby="thermal-results-title" className="mt-6">
                <h2 id="thermal-results-title" className="font-semibold text-xl">
                  Résultats de la conduction
                </h2>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Result
                    label="Résistance totale Rt"
                    value={scientific(analysis.result.totalResistance)}
                    unit="m²·K/W"
                  />
                  <Result label="Conductance U" value={scientific(analysis.result.uValue)} unit="W/(m²·K)" />
                  <Result label="Flux de chaleur Φ" value={scientific(analysis.result.flux)} unit="W" />
                  <Result
                    label="ΔT surfacique"
                    value={scientific(analysis.result.insideSurfaceTemp - analysis.result.outsideSurfaceTemp)}
                    unit="°C"
                  />
                </dl>
              </section>

              <section aria-labelledby="thermal-drops-title" className="mt-6">
                <h2 id="thermal-drops-title" className="font-semibold text-lg">
                  Chute de température par couche
                </h2>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {analysis.result.drops.map((drop) => (
                    <div key={drop.label} className="rounded-md border border-line bg-sunken p-3">
                      <dt className="text-ink-muted text-xs">{drop.label}</dt>
                      <dd className="mt-1 font-mono text-sm tnum">
                        {drop.drop.toFixed(3)} °C · e/λ = {(drop.thickness / drop.conductivity).toFixed(4)}{' '}
                        m²·K/W
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section aria-labelledby="thermal-steps-title" className="mt-6">
                <h2 id="thermal-steps-title" className="font-semibold text-lg">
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
    </div>
  );
}
