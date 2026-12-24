/** Minuscules, sans accent, apostrophes et espaces normalisés. La longueur du texte est conservée au mieux. */
export const normalize = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[–—]/g, '-');

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface Span {
  start: number;
  end: number;
}

/** Occurrences d'une expression en mots entiers, pluriels simples compris. */
export function findPhrase(text: string, phrase: string): Span[] {
  const body = phrase.split(/\s+/).map(escapeRegExp).join('s?\\s+');
  const re = new RegExp(`(?<![a-z0-9])${body}[sx]?(?![a-z0-9])`, 'g');
  return Array.from(text.matchAll(re), (m) => ({ start: m.index, end: m.index + m[0].length }));
}

export const contains = (outer: Span, inner: Span): boolean =>
  outer.start <= inner.start && outer.end >= inner.end;
