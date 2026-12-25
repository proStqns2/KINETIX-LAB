interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  /** Valeur lue par les lecteurs d'écran, unité comprise. */
  valueText?: string;
  id?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** Curseur natif : accessible au clavier et sans dépendance Radix dans les routes 3D. */
export function Slider({ value, min, max, step, label, valueText, id, disabled, onChange }: SliderProps) {
  return (
    <input
      id={id}
      type="range"
      aria-label={label}
      disabled={disabled}
      aria-valuetext={valueText}
      value={value}
      min={min}
      max={max}
      step={step}
      className="block h-2 w-full cursor-pointer accent-accent"
      onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
    />
  );
}
