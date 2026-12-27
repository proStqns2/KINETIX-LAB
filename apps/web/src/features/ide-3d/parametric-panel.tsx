import { Button, Slider } from '@kinetix/ui';
import { type BracketParameters, DEFAULT_BRACKET_PARAMETERS } from '@/shared/cad/parametric';

interface ParametricPanelProps {
  parameters: BracketParameters;
  onChange: (parameters: BracketParameters) => void;
  onApply: () => void;
}

const FIELDS = [
  { key: 'width', label: 'Largeur', min: 20, max: 200 },
  { key: 'height', label: 'Hauteur', min: 20, max: 160 },
  { key: 'depth', label: 'Profondeur', min: 20, max: 160 },
] as const;

export function ParametricPanel({ parameters, onChange, onApply }: ParametricPanelProps) {
  const update = (key: keyof BracketParameters, value: number) => {
    if (Number.isFinite(value) && value > 0) onChange({ ...parameters, [key]: value });
  };

  return (
    <section
      aria-labelledby="parametric-title"
      className="rounded-lg border border-line-strong bg-surface p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="parametric-title" className="font-semibold text-sm">
            Atelier paramétrique · bâti
          </h3>
          <p className="mt-1 text-ink-muted text-xs">
            Dimensions en millimètres, génération OpenSCAD locale.
          </p>
        </div>
        <span className="rounded-sm border border-line-strong px-2 py-1 font-mono text-[11px] text-ink-muted">
          8 primitives
        </span>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {FIELDS.map((field) => (
          <div key={field.key}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor={`bracket-${field.key}`} className="text-ink-muted">
                {field.label}
              </label>
              <output htmlFor={`bracket-${field.key}-range`} className="font-mono tnum text-ink">
                {parameters[field.key].toFixed(0)} mm
              </output>
            </div>
            <Slider
              id={`bracket-${field.key}-range`}
              label={`${field.label} du bâti`}
              value={parameters[field.key]}
              min={field.min}
              max={field.max}
              step={1}
              valueText={`${parameters[field.key]} millimètres`}
              onChange={(value) => update(field.key, value)}
            />
            <input
              id={`bracket-${field.key}`}
              type="number"
              min={field.min}
              max={field.max}
              step={1}
              value={parameters[field.key]}
              aria-label={`${field.label} numérique du bâti`}
              className="mt-2 h-8 w-full rounded-md border border-line-strong bg-sunken px-2 font-mono text-xs text-ink"
              onChange={(event) => update(field.key, event.currentTarget.valueAsNumber)}
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={onApply}>
          Générer et exécuter
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onChange(DEFAULT_BRACKET_PARAMETERS)}>
          Réinitialiser
        </Button>
      </div>
    </section>
  );
}
