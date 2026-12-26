import type { Complex } from '@kinetix/science-core/complex';

export function scientific(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  return value.toLocaleString('fr-FR', { maximumSignificantDigits: digits });
}

export function complexValue(value: Complex, unit = ''): string {
  const sign = value.im >= 0 ? '+' : '−';
  return `${scientific(value.re)} ${sign} j${scientific(Math.abs(value.im))}${unit ? ` ${unit}` : ''}`;
}

/** Pourcentage affiché à l’écran : trois décimales et virgule décimale française. */
export function percent(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  return `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} %`;
}

export function frequencyValue(omega: number | null): string {
  if (omega === null) return 'N/A';
  return `${scientific(omega)} rad/s · ${scientific(omega / (2 * Math.PI))} Hz`;
}
