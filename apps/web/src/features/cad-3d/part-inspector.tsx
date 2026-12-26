import { Button, Slider } from '@kinetix/ui';
import { MATERIAL_PRESETS, materialPreset } from '@/shared/cad/materials';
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
  const dimensions = part.dimensions ?? { width: 1, height: 1, depth: 1, radius: 0.5 };
  const materialId = part.materialId ?? 'aluminium-6061';
  const material = materialPreset(materialId);
  const density = part.densityKgM3 ?? material.densityKgM3;
  const roughness = part.roughness ?? material.roughness;
  const metalness = part.metalness ?? material.metalness;
  const changeDimension = (key: keyof typeof dimensions, value: number) => {
    if (Number.isFinite(value) && value > 0) onChange({ dimensions: { ...dimensions, [key]: value } });
  };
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
      <label className="mt-4 block text-sm" htmlFor="piece-material">
        Matériau
      </label>
      <select
        id="piece-material"
        value={materialId}
        className="mt-1 h-10 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
        onChange={(event) => {
          const next = materialPreset(event.currentTarget.value);
          onChange({
            materialId: next.id,
            densityKgM3: next.densityKgM3,
            roughness: next.roughness,
            metalness: next.metalness,
            color: next.color,
          });
        }}
      >
        {MATERIAL_PRESETS.map((preset) => (
          <option key={preset.id} value={preset.id}>
            {preset.label} · {preset.densityKgM3} kg/m³
          </option>
        ))}
      </select>
      <p className="mt-1 text-ink-muted text-xs">Densité utilisée : {density} kg/m³</p>
      <Slider
        label="Rugosité de la pièce"
        value={roughness}
        min={0}
        max={1}
        step={0.05}
        valueText={roughness.toFixed(2)}
        onChange={(next) => onChange({ roughness: next })}
      />
      <Slider
        label="Métallicité de la pièce"
        value={metalness}
        min={0}
        max={1}
        step={0.05}
        valueText={metalness.toFixed(2)}
        onChange={(next) => onChange({ metalness: next })}
      />
      <fieldset className="mt-4">
        <legend className="font-medium text-sm">Dimensions paramétriques (mm)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['width', 'height', 'depth', 'radius'] as const).map((key) => (
            <label key={key} className="text-ink-muted text-xs">
              {key === 'width'
                ? 'Largeur'
                : key === 'height'
                  ? 'Hauteur'
                  : key === 'depth'
                    ? 'Profondeur'
                    : 'Rayon'}
              <input
                type="number"
                min="0.001"
                step="0.1"
                required
                aria-label={`Dimension ${key}`}
                value={dimensions[key]}
                className="mt-1 h-9 w-full rounded-md border border-line-strong bg-sunken px-2 text-ink"
                onChange={(event) => changeDimension(key, event.currentTarget.valueAsNumber)}
              />
            </label>
          ))}
        </div>
      </fieldset>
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
