import {
  analyseCircuit,
  CIRCUIT_PRESETS,
  type CircuitSpec,
  type FrequencyPoint,
} from '@kinetix/science-core';
import { Badge, Slider } from '@kinetix/ui';
import { useMemo, useState } from 'react';
import { formatSI } from '@/lib/format';
import { MEDIA } from '@/lib/media';
import { BomRow, RoverkitSection, RoverkitShell } from '@/shared/roverkit/shell';
import { scientific } from '@/shared/science/format';

/** Composants électroniques réels (BOM). */
const BOM: { name: string; detail: string }[] = [
  { name: 'Source de tension', detail: 'Alim continu 5 V' },
  { name: 'Résistance R1', detail: '1 kΩ 1/4 W' },
  { name: 'Résistance R2', detail: '10 kΩ 1/4 W' },
  { name: 'Condensateur C', detail: '100 nF céramique' },
  { name: 'Inductance L', detail: '10 mH' },
  { name: 'Relais / transistor', detail: 'Pilotage de charge' },
  { name: 'LED indicatrice', detail: '+ résistance de limiteur' },
  { name: 'Multimètre', detail: 'Mesure tension / courant' },
  { name: 'Oscilloscope', detail: 'Signaux temporels' },
  { name: 'Plaque d’essai', detail: 'Ponts et fils' },
];

const FIRST_PRESET = CIRCUIT_PRESETS[0];
const PRESET_OPTIONS = CIRCUIT_PRESETS.map((p) => ({ id: p.id, name: p.name }));

export default function ElectronicsSparkPage() {
  const [presetId, setPresetId] = useState<string>(FIRST_PRESET?.id ?? 'divider');
  const preset = CIRCUIT_PRESETS.find((p) => p.id === presetId) ?? FIRST_PRESET;
  const [spec, setSpec] = useState<CircuitSpec>(preset?.spec ?? ({} as CircuitSpec));
  const [checked, setChecked] = useState<boolean[]>(() => BOM.map(() => false));

  // Recalcule à chaque modification du spec : calcul réel via le moteur.
  const analysis = useMemo(() => analyseCircuit(spec), [spec]);
  const z = analysis.impedance;
  const power = analysis.power;

  const update = (patch: Partial<CircuitSpec>) => setSpec((s) => ({ ...s, ...patch }));
  const choosePreset = (id: string) => {
    const p = CIRCUIT_PRESETS.find((x) => x.id === id);
    if (p) {
      setSpec(p.spec);
      setPresetId(id);
    }
  };

  return (
    <RoverkitShell
      title="Electronics Spark"
      subtitle="Circuits RLC, filtres et bilan de puissance : choisissez un préréglage, ajustez les valeurs, le moteur calcule l'impédance, la puissance et la réponse fréquentielle."
      badge={{ label: 'Calcul réel · moteur local', tone: 'ok' }}
      background={MEDIA.simulationBackground}
      left={
        <>
          <RoverkitSection id="bom" title="Bill of materials" description="Composants" count={BOM.length}>
            <ul className="flex flex-col gap-0.5">
              {BOM.map((b, i) => (
                <BomRow
                  key={b.name}
                  checked={checked[i] ?? false}
                  name={b.name}
                  detail={b.detail}
                  onToggle={() => setChecked((prev) => prev.map((c, j) => (j === i ? !c : c)))}
                />
              ))}
            </ul>
          </RoverkitSection>
          <RoverkitSection id="presets" title="Préréglages" description="Topologies">
            <ul className="flex flex-col gap-1">
              {PRESET_OPTIONS.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => choosePreset(p.id)}
                    className={`w-full rounded-md px-3 py-1.5 text-left text-sm transition-colors hover:bg-elevated ${
                      p.id === presetId ? 'bg-elevated font-medium' : 'text-ink-muted'
                    }`}
                  >
                    {p.name}
                  </button>
                </li>
              ))}
            </ul>
          </RoverkitSection>
        </>
      }
      center={
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-line flex flex-wrap items-center gap-3 border-b bg-sunken/60 px-4 py-3">
            <Badge tone="neutral">{preset?.name ?? '—'}</Badge>
            <span className="ml-auto font-mono text-xs text-ink-faint">
              {spec.kind} · {formatSI(spec.frequency / 1000, 1)} kHz
            </span>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-2">
            <div className="rounded-md border border-line bg-sunken/40 p-3">
              <h3 className="font-semibold text-sm">Schéma du circuit</h3>
              <p className="mt-1 text-ink-muted text-xs">Topologie {spec.kind}.</p>
              <CircuitSchematic spec={spec} />
            </div>
            <div className="flex flex-col gap-3">
              <div className="rounded-md border border-line bg-sunken/40 p-3">
                <h3 className="font-semibold text-sm">Paramètres</h3>
                <div className="mt-3 flex flex-col gap-3">
                  <Slider
                    id="freq"
                    label="Fréquence"
                    min={100}
                    max={1_000_000}
                    step={100}
                    value={spec.frequency}
                    valueText={`${formatSI(spec.frequency / 1000, 1)} kHz`}
                    onChange={(v) => update({ frequency: v })}
                  />
                  <Slider
                    id="r1"
                    label="Résistance R1"
                    min={1}
                    max={1_000_000}
                    step={1}
                    value={spec.resistance}
                    valueText={`${formatSI(spec.resistance, 0)} Ω`}
                    onChange={(v) => update({ resistance: v })}
                  />
                  {spec.resistance2 !== undefined ? (
                    <Slider
                      id="r2"
                      label="Résistance R2"
                      min={1}
                      max={1_000_000}
                      step={1}
                      value={spec.resistance2}
                      valueText={`${formatSI(spec.resistance2, 0)} Ω`}
                      onChange={(v) => update({ resistance2: v })}
                    />
                  ) : null}
                  {spec.inductance !== undefined && spec.inductance > 0 ? (
                    <Slider
                      id="l"
                      label="Inductance L"
                      min={0.001}
                      max={1}
                      step={0.001}
                      value={spec.inductance}
                      valueText={`${formatSI(spec.inductance * 1000, 1)} mH`}
                      onChange={(v) => update({ inductance: v })}
                    />
                  ) : null}
                  {spec.capacitance !== undefined && spec.capacitance > 0 ? (
                    <Slider
                      id="c"
                      label="Capacité C"
                      min={0.000000001}
                      max={0.001}
                      step={0.000000001}
                      value={spec.capacitance}
                      valueText={`${formatSI(spec.capacitance * 1e9, 0)} nF`}
                      onChange={(v) => update({ capacitance: v })}
                    />
                  ) : null}
                </div>
              </div>
              <div className="rounded-md border border-line bg-sunken/40 p-3">
                <h3 className="font-semibold text-sm">Bilan de puissance</h3>
                <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                  <Metric label="Active" value={formatSI(power.active, 2)} unit="W" />
                  <Metric label="Réactive" value={formatSI(power.reactive, 2)} unit="var" />
                  <Metric label="Apparante" value={formatSI(power.apparent, 2)} unit="VA" />
                </dl>
              </div>
            </div>
          </div>
        </div>
      }
      right={
        <>
          <RoverkitSection id="impedance" title="Impédance" description="À la fréquence">
            <dl className="flex flex-col gap-2 text-sm">
              <Spec label="Module |Z|" value={`${scientific(Math.hypot(z.re, z.im))} Ω`} />
              <Spec label="Partie R" value={`${formatSI(z.re, 1)} Ω`} />
              <Spec label="Partie X" value={`${formatSI(z.im, 1)} Ω`} />
              <Spec label="Phase" value={`${formatSI((Math.atan2(z.im, z.re) * 180) / Math.PI, 0)}°`} />
            </dl>
          </RoverkitSection>
          <RoverkitSection id="filter" title="Filtre" description="Résonance et bande">
            <dl className="flex flex-col gap-2 text-sm">
              <Spec
                label="Résonance"
                value={
                  analysis.resonanceOmega ? `${formatSI(analysis.resonanceOmega / (2 * Math.PI), 1)} Hz` : '—'
                }
              />
              <Spec
                label="Facteur Q"
                value={analysis.qualityFactor ? formatSI(analysis.qualityFactor, 2) : '—'}
              />
              <Spec
                label="Bande"
                value={analysis.bandwidth ? `${formatSI(analysis.bandwidth / (2 * Math.PI), 1)} Hz` : '—'}
              />
            </dl>
          </RoverkitSection>
          <RoverkitSection id="bode" title="Réponse fréquentielle" description="Gain (dB)">
            <BodeChart bode={analysis.bode} />
          </RoverkitSection>
        </>
      }
    />
  );
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="rounded-md border border-line bg-sunken p-2">
      <dt className="text-ink-muted text-xs">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm tnum">
        {value}
        {unit ? <span className="text-ink-faint"> {unit}</span> : null}
      </dd>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-mono tnum">{value}</dd>
    </div>
  );
}

/** Schéma SVG simplifié selon la topologie. */
function CircuitSchematic({ spec }: { spec: CircuitSpec }) {
  const hasL = spec.inductance !== undefined && spec.inductance > 0;
  const hasC = spec.capacitance !== undefined && spec.capacitance > 0;
  const labels: string[] = [];
  labels.push(`V${spec.voltage}V`);
  labels.push(`R ${formatSI(spec.resistance, 0)}Ω`);
  if (spec.resistance2 !== undefined) labels.push(`R ${formatSI(spec.resistance2, 0)}Ω`);
  if (hasL) labels.push(`L ${formatSI((spec.inductance ?? 0) * 1000, 1)}mH`);
  if (hasC) labels.push(`C ${formatSI((spec.capacitance ?? 0) * 1e9, 0)}nF`);
  return (
    <div className="mt-3">
      <svg viewBox="0 0 240 140" className="w-full" role="img" aria-label="Schéma du circuit">
        <rect
          x={8}
          y={8}
          width={224}
          height={124}
          rx={8}
          fill="var(--k-canvas)"
          stroke="var(--k-line-strong)"
        />
        {/* source */}
        <circle cx={30} cy={70} r={10} fill="none" stroke="var(--k-accent)" strokeWidth={2} />
        <line x1={30} y1={60} x2={30} y2={80} stroke="var(--k-line-strong)" />
        <text x={12} y={50} fill="var(--k-ink-muted)" fontSize={9}>
          V
        </text>
        {/* R */}
        <line x1={60} y1={70} x2={90} y2={70} stroke="var(--k-ink)" strokeWidth={2} />
        <rect x={70} y={64} width={20} height={12} fill="none" stroke="var(--k-ink)" />
        <text x={72} y={60} fill="var(--k-ink-muted)" fontSize={9}>
          R
        </text>
        {/* L ou C */}
        {hasL ? (
          <path d="M 120 70 q 5 -8 10 0 q 5 -8 10 0" fill="none" stroke="var(--k-ink)" strokeWidth={2} />
        ) : null}
        {hasC ? (
          <g>
            <line x1={118} y1={64} x2={118} y2={76} stroke="var(--k-ink)" strokeWidth={2} />
            <line x1={128} y1={64} x2={128} y2={76} stroke="var(--k-ink)" strokeWidth={2} />
          </g>
        ) : null}
        {/* second R */}
        {spec.resistance2 !== undefined ? (
          <g>
            <line x1={148} y1={70} x2={178} y2={70} stroke="var(--k-ink)" strokeWidth={2} />
            <rect x={158} y={64} width={20} height={12} fill="none" stroke="var(--k-ink)" />
            <text x={160} y={60} fill="var(--k-ink-muted)" fontSize={9}>
              R
            </text>
          </g>
        ) : null}
        {/* sortie */}
        <line x1={178} y1={70} x2={208} y2={70} stroke="var(--k-line-strong)" />
        <circle cx={210} cy={70} r={3} fill="var(--k-accent)" />
        {labels.map((l) => (
          <text key={l} x={12} y={110 + labels.indexOf(l) * 11} fill="var(--k-ink-faint)" fontSize={8}>
            {l}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Trace de gain en dB sur une plage fréquentielle, calculée. */
function BodeChart({ bode }: { bode: FrequencyPoint[] }) {
  const w = 260;
  const h = 120;
  const gains = bode.map((b) => b.gainDb);
  const min = gains.length ? Math.min(...gains) : 0;
  const max = gains.length ? Math.max(...gains) : 1;
  const range = max - min || 1;
  const pts = bode
    .map((b, i) => {
      const x = 4 + (i / (bode.length - 1 || 1)) * (w - 8);
      const y = h - 8 - ((b.gainDb - min) / range) * (h - 20);
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Courbe de gain en dB">
      <rect x={2} y={2} width={w - 4} height={h - 4} rx={6} fill="var(--k-canvas)" stroke="var(--k-line)" />
      <line x1={4} y1={h - 8} x2={w - 4} y2={h - 8} stroke="var(--k-line)" />
      <line x1={4} y1={2} x2={4} y2={h - 8} stroke="var(--k-line)" />
      {pts ? <polyline points={pts} fill="none" stroke="var(--k-accent)" strokeWidth={2} /> : null}
      <text x={6} y={14} fill="var(--k-ink-faint)" fontSize={9}>
        {formatSI(max, 1)} dB
      </text>
      <text x={6} y={h - 12} fill="var(--k-ink-faint)" fontSize={9}>
        {formatSI(min, 1)} dB
      </text>
    </svg>
  );
}
