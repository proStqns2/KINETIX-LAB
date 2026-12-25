import { LAYER_IDS, type LayerId, type LayerVisibility } from '@kinetix/viz';

const LABELS: Record<LayerId, string> = {
  solides: 'Solides',
  liaisons: 'Liaisons',
  axes: 'Axes',
  classes: 'Classes',
  cotes: 'Cotes',
  cartouche: 'Cartouche',
  traces: 'Traces',
};

export function LayerControls({
  value,
  onChange,
}: {
  value: LayerVisibility;
  onChange: (next: LayerVisibility) => void;
}) {
  return (
    <details className="relative">
      <summary className="cursor-pointer rounded-md px-2 py-1 text-sm text-ink-muted hover:bg-elevated hover:text-ink">
        Calques (7)
      </summary>
      <fieldset className="absolute right-0 z-popover mt-1 grid w-44 gap-1 rounded-md border border-line-strong bg-elevated p-3 shadow-lg">
        <legend className="sr-only">Calques du schéma</legend>
        {LAYER_IDS.map((id) => (
          <label key={id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={value[id]}
              onChange={(event) => onChange({ ...value, [id]: event.currentTarget.checked })}
            />
            {LABELS[id]}
          </label>
        ))}
      </fieldset>
    </details>
  );
}
