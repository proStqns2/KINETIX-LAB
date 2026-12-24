import { Slider as Radix } from 'radix-ui';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  /** Valeur lue par les lecteurs d'écran, unité comprise. */
  valueText?: string;
  onChange: (value: number) => void;
}

export function Slider({ value, min, max, step, label, valueText, onChange }: SliderProps) {
  return (
    <Radix.Root
      className="relative flex h-8 w-full touch-none select-none items-center"
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={([v]) => v !== undefined && onChange(v)}
    >
      <Radix.Track className="relative h-1 grow rounded-full bg-line-strong">
        <Radix.Range className="absolute h-full rounded-full bg-accent" />
      </Radix.Track>
      <Radix.Thumb
        aria-label={label}
        aria-valuetext={valueText}
        className="block size-4 cursor-grab rounded-full border-2 border-accent bg-ink active:cursor-grabbing"
      />
    </Radix.Root>
  );
}
