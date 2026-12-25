import { LIBRARY, type MechanismDef, type Params } from '@kinetix/domain-kinematics';
import { Slider } from '@kinetix/ui';
import { useId } from 'react';
import { formatValue } from '@/lib/format';

interface MechanismSelectProps {
  value: string;
  onChange: (id: string) => void;
  label?: string;
  disabled?: boolean;
}

export function MechanismSelect({
  value,
  onChange,
  label = 'Mécanisme',
  disabled = false,
}: MechanismSelectProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="mt-2 h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-ink disabled:opacity-60"
      >
        {LIBRARY.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}

interface ParameterControlsProps {
  def: MechanismDef;
  params: Params;
  onChange: (id: string, value: number) => void;
  disabled?: boolean;
}

/** Paramètres bornés par la définition du mécanisme, avec leurs unités. */
export function ParameterControls({ def, params, onChange, disabled = false }: ParameterControlsProps) {
  const id = useId();
  if (def.params.length === 0) return <p className="text-ink-muted text-sm">Aucun paramètre à régler.</p>;
  return (
    <div className="space-y-4">
      {def.params.map((param) => {
        const inputId = `${id}-${param.id}`;
        const value = params[param.id] ?? param.default;
        return (
          <div key={param.id}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={inputId}>{param.label}</label>
              <output htmlFor={inputId} className="font-mono tnum">
                {formatValue(value, param.unit)}
              </output>
            </div>
            <Slider
              id={inputId}
              label={param.label}
              value={value}
              min={param.min}
              max={param.max}
              step={param.step}
              valueText={formatValue(value, param.unit)}
              disabled={disabled}
              onChange={(next) => onChange(param.id, next)}
            />
          </div>
        );
      })}
    </div>
  );
}
