const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const fine = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export const formatNumber = (n: number): string => number.format(Object.is(n, -0) ? 0 : n);
export const formatMs = (ms: number): string =>
  ms < 0.01 ? '< 0,01 ms' : `${ms < 10 ? fine.format(ms) : number.format(ms)} ms`;
export const formatValue = (n: number, unit: string): string =>
  `${formatNumber(n)}${unit === '°' ? '°' : unit ? `\u202f${unit}` : ''}`;
export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'medium' });
