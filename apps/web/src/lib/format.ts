const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const fine = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export const formatNumber = (n: number): string => number.format(Object.is(n, -0) ? 0 : n);
export const formatMs = (ms: number): string =>
  ms < 0.01 ? '< 0,01 ms' : `${ms < 10 ? fine.format(ms) : number.format(ms)} ms`;
export const formatValue = (n: number, unit: string): string =>
  `${formatNumber(n)}${unit === '°' ? '°' : unit ? `\u202f${unit}` : ''}`;
export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'medium' });

/**
 * Format SI unique pour les angles et grandeurs physiques : stabilise la chaîne
 * affichée (évite les re-renders de chaînes flottantes IEEE 754 comme
 * `204.58897999999957 °`). Centralise le formatage pour /spark et /simlab.
 */
export const formatSI = (n: number, digits = 1): string =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits }).format(Object.is(n, -0) ? 0 : n);
