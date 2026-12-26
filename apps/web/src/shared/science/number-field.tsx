import { useEffect, useId, useRef, useState } from 'react';
import { useLab } from '@/store/lab';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number | 'any';
  unit?: string;
  disabled?: boolean;
}

function displayValue(value: number, mode: 'etudiant' | 'ingenieur', precision: number): string {
  if (mode === 'ingenieur') return String(value);
  return String(Number(value.toPrecision(precision)));
}

/** Champ numérique contrôlé qui accepte la saisie intermédiaire sans inventer de valeur. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 'any',
  unit,
  disabled = false,
}: NumberFieldProps) {
  const id = useId();
  const mode = useLab((state) => state.scienceMode);
  const precision = useLab((state) => state.precision);
  const focused = useRef(false);
  const [text, setText] = useState(() => displayValue(value, mode, precision));
  useEffect(() => {
    if (!focused.current) setText(displayValue(value, mode, precision));
  }, [value, mode, precision]);
  const commit = (raw: string) => {
    setText(raw);
    const next = Number(raw);
    if (raw.trim() && Number.isFinite(next)) onChange(next);
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm text-ink-muted">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={text}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onFocus={() => {
            focused.current = true;
          }}
          onChange={(event) => commit(event.currentTarget.value)}
          onBlur={() => {
            focused.current = false;
            setText(displayValue(value, mode, precision));
          }}
          className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-sunken px-3 font-mono text-sm tnum text-ink outline-none focus:border-accent disabled:opacity-50"
        />
        {unit && <span className="w-16 shrink-0 font-mono text-xs text-ink-muted">{unit}</span>}
      </div>
    </div>
  );
}
