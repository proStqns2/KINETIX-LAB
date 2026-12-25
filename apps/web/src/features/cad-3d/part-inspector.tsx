import { Button, Slider } from '@kinetix/ui';
import type { CadPart, Vec3 } from '@/shared/cad/model';

interface InspectorProps {
  part: CadPart;
  onChange: (patch: Partial<CadPart>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

function VectorControls({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: Vec3;
  min: number;
  max: number;
  step: number;
  onChange: (value: Vec3) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="font-medium text-sm">{label}</legend>
      {(['X', 'Y', 'Z'] as const).map((axis, index) => (
        <div key={axis} className="mt-2">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-ink-muted">{axis}</span>
            <output className="font-mono tnum">{value[index]?.toFixed(2)}</output>
          </div>
          <Slider
            label={`${label} ${axis} de la pièce`}
            value={value[index] ?? 0}
            min={min}
            max={max}
            step={step}
            valueText={`${value[index]?.toFixed(2)}`}
            onChange={(next) => {
              const vector: Vec3 = [value[0] ?? 0, value[1] ?? 0, value[2] ?? 0];
              vector[index] = next;
              onChange(vector);
            }}
          />
        </div>
      ))}
    </fieldset>
  );
}

export function PartInspector({ part, onChange, onDuplicate, onRemove }: InspectorProps) {
  return (
    <section aria-labelledby="piece-inspector" className="p-4">
      <h2 id="piece-inspector" className="font-semibold text-lg">
        Pièce sélectionnée
      </h2>
      <label className="mt-4 block text-sm" htmlFor="piece-name">
        Nom
      </label>
      <input
        id="piece-name"
        key={part.id}
        defaultValue={part.name}
        maxLength={60}
        className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink"
        onBlur={(event) => {
          const name = event.currentTarget.value.trim();
          if (name) onChange({ name });
          else event.currentTarget.value = part.name;
        }}
      />
      <label className="mt-4 flex items-center justify-between gap-3 text-sm" htmlFor="piece-color">
        Couleur
        <input
          id="piece-color"
          type="color"
          value={part.color}
          className="size-10 cursor-pointer rounded border border-line-strong bg-sunken p-1"
          onChange={(event) => onChange({ color: event.currentTarget.value })}
        />
      </label>
      <VectorControls
        label="Position"
        value={part.position}
        min={-10}
        max={10}
        step={0.1}
        onChange={(position) => onChange({ position })}
      />
      <VectorControls
        label="Rotation"
        value={part.rotation}
        min={-Math.PI}
        max={Math.PI}
        step={0.05}
        onChange={(rotation) => onChange({ rotation })}
      />
      <VectorControls
        label="Échelle"
        value={part.scale}
        min={0.1}
        max={5}
        step={0.05}
        onChange={(scale) => onChange({ scale })}
      />
      <div className="mt-6 flex flex-wrap gap-2">
        <Button size="sm" onClick={onDuplicate}>
          Dupliquer
        </Button>
        <Button size="sm" variant="ghost" onClick={onRemove}>
          Supprimer la pièce
        </Button>
      </div>
    </section>
  );
}
