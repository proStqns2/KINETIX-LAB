import type { MechanismDef, ParamDef } from '@kinetix/domain-kinematics';
import { contains, findPhrase, type Span } from './text';

export interface ParamReading {
  param: ParamDef;
  /** Valeur demandée, convertie dans l'unité du paramètre. */
  requested: number;
  /** Valeur retenue après bornage. */
  value: number;
}

export interface Readings {
  readings: ParamReading[];
  /** Nombres présents dans l'énoncé mais que le moteur n'a pas su relier à un paramètre. */
  unassigned: string[];
}

interface NumberToken extends Span {
  value: number;
  unit: string;
  raw: string;
}

const LENGTHS: Record<string, number> = { mm: 1, cm: 10, dm: 100, m: 1000 };
const ANGLES = new Set(['°', 'deg', 'degre', 'degres']);
const NEUTRAL = new Set(['', 'dent', 'dents', 'fois', 'x']);
const NUMBER =
  /(?<![a-z0-9.,])(-?\d+(?:[.,]\d+)?)\s*(mm|cm|dm|m|°|degres?|deg|dents?|fois|x|tr\/min|rpm|tours?|kg|n|kn|bars?|w|kw|v|s|hz|%)?(?![a-z0-9])/g;

const tokenize = (text: string, ignored: Span[]): NumberToken[] =>
  Array.from(text.matchAll(NUMBER), (m) => ({
    start: m.index,
    end: m.index + m[0].trimEnd().length,
    value: Number((m[1] as string).replace(',', '.')),
    unit: m[2] ?? '',
    raw: m[0].trim(),
  })).filter((t) => !ignored.some((span) => contains(span, { start: t.start, end: t.start + 1 })));

function convert(token: NumberToken, param: ParamDef): number | null {
  if (param.unit === 'mm') {
    if (token.unit === '') return token.value;
    const factor = LENGTHS[token.unit];
    return factor === undefined ? null : token.value * factor;
  }
  if (param.unit === '°') return token.unit === '' || ANGLES.has(token.unit) ? token.value : null;
  return NEUTRAL.has(token.unit) ? token.value : null;
}

interface Mention extends Span {
  param: ParamDef;
}

function findMentions(text: string, def: MechanismDef): Mention[] {
  const all = def.params.flatMap((param) =>
    [...param.words, `${param.symbol} =`, `${param.id} =`].flatMap((word) =>
      findPhrase(text, word.toLowerCase()).map((span) => ({ ...span, param })),
    ),
  );
  // « avant-bras » l'emporte sur « bras » au même endroit.
  return all.filter((a) => !all.some((b) => b !== a && contains(b, a) && b.end - b.start > a.end - a.start));
}

const MAX_GAP = 32;

/** Relie chaque nombre au paramètre nommé juste avant, sinon juste après. */
export function readParams(text: string, def: MechanismDef, ignored: Span[]): Readings {
  const mentions = findMentions(text.replace(/\s*=\s*/g, ' = '), def);
  const tokens = tokenize(text.replace(/\s*=\s*/g, ' = '), ignored);
  const readings: ParamReading[] = [];
  const unassigned: string[] = [];
  const taken = new Set<string>();

  tokens.forEach((token, i) => {
    const previousEnd = tokens[i - 1]?.end ?? 0;
    const nextStart = tokens[i + 1]?.start ?? text.length + 2;
    const usable = (m: Mention, gap: number) =>
      gap >= 0 && gap <= MAX_GAP && !taken.has(m.param.id) && convert(token, m.param) !== null;
    const before = mentions
      .filter((m) => m.start >= previousEnd && usable(m, token.start - m.end))
      .sort((a, b) => b.end - a.end)[0];
    const after = mentions
      .filter((m) => m.end <= nextStart && usable(m, m.start - token.end))
      .sort((a, b) => a.start - b.start)[0];
    // « 3 satellites » : un nom dénombrable collé au nombre prime sur ce qui précède.
    const counted = after?.param.unit === '' && after.start - token.end <= 1;
    const mention = counted ? after : (before ?? after);
    if (!mention) {
      unassigned.push(token.raw);
      return;
    }
    const { param } = mention;
    const requested = convert(token, param) as number;
    taken.add(param.id);
    readings.push({ param, requested, value: Math.min(param.max, Math.max(param.min, requested)) });
  });
  return { readings, unassigned };
}
