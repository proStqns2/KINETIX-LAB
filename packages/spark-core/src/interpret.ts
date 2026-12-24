import {
  defaultParams,
  LIBRARY,
  type MechanismDef,
  type Params,
  sanitizeParams,
} from '@kinetix/domain-kinematics';
import { type ParamReading, readParams } from './readings';
import { findPhrase, normalize, type Span } from './text';

export type Interpretation =
  | {
      kind: 'match';
      def: MechanismDef;
      params: Params;
      /** Expressions de l'énoncé qui ont désigné le mécanisme. */
      evidence: string[];
      readings: ParamReading[];
      unassigned: string[];
      /** Autres mécanismes également évoqués. */
      alternatives: MechanismDef[];
    }
  | {
      kind: 'patch';
      def: MechanismDef;
      params: Params;
      readings: ParamReading[];
      unassigned: string[];
    }
  | { kind: 'unknown'; reason: string };

export interface CurrentModel {
  def: MechanismDef;
  params: Params;
}

/** Couples de mots qui désignent un mécanisme sans le nommer. */
const COMBINATIONS: Record<string, string[][]> = {
  'bielle-manivelle': [['manivelle', 'bielle']],
  'quatre-barres': [
    ['manivelle', 'balancier'],
    ['bielle', 'balancier'],
  ],
  'verin-chape': [['verin', 'levier']],
  'bras-2r': [['bras', 'avant-bras']],
};

interface Candidate {
  def: MechanismDef;
  score: number;
  evidence: string[];
  spans: Span[];
}

function candidates(text: string): Candidate[] {
  return LIBRARY.flatMap((def) => {
    const hits = def.aliases.flatMap((alias) => findPhrase(text, alias).map((span) => ({ alias, span })));
    const pairs = (COMBINATIONS[def.id] ?? []).filter((words) =>
      words.every((w) => findPhrase(text, w).length > 0),
    );
    if (hits.length === 0 && pairs.length === 0) return [];
    const longest = Math.max(0, ...hits.map((h) => h.alias.length));
    return [
      {
        def,
        score: longest + pairs.length * 12,
        evidence: [...new Set([...hits.map((h) => h.alias), ...pairs.map((p) => p.join(' + '))])],
        spans: hits.map((h) => h.span),
      },
    ];
  }).sort((a, b) => b.score - a.score);
}

const apply = (def: MechanismDef, base: Params, readings: ParamReading[]): Params =>
  sanitizeParams(def, { ...base, ...Object.fromEntries(readings.map((r) => [r.param.id, r.value])) });

/** Moteur de niveau A : déterministe, instantané, sans clé ni réseau. */
export function interpret(input: string, current?: CurrentModel): Interpretation {
  const text = normalize(input).trim();
  if (text.length < 2) return { kind: 'unknown', reason: "L'énoncé est vide." };

  const [best, ...others] = candidates(text);
  if (best) {
    const { readings, unassigned } = readParams(text, best.def, best.spans);
    return {
      kind: 'match',
      def: best.def,
      params: apply(best.def, defaultParams(best.def), readings),
      evidence: best.evidence,
      readings,
      unassigned,
      alternatives: others.filter((o) => o.score >= best.score * 0.6).map((o) => o.def),
    };
  }

  if (current) {
    const { readings, unassigned } = readParams(text, current.def, []);
    if (readings.length > 0) {
      const params = apply(current.def, current.params, readings);
      return { kind: 'patch', def: current.def, params, readings, unassigned };
    }
  }
  return {
    kind: 'unknown',
    reason: `Aucun des ${LIBRARY.length} mécanismes de la bibliothèque ne correspond à cet énoncé.`,
  };
}
