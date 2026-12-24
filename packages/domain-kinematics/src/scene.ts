import type { Joint } from './joints';
import type { Body, Mechanism, Space } from './mobility';
import type { Vec3 } from './vec';

/** Scène 2D en millimètres, y vers le haut. Décrit QUOI dessiner ; `@kinetix/viz` décide comment. */
export type P2 = readonly [number, number];

export type SceneElement =
  | { kind: 'bar'; body: string; points: P2[]; closed?: boolean }
  | { kind: 'disc'; body: string; center: P2; radius: number; angle: number; teeth?: number }
  | { kind: 'outline'; body: string; points: P2[]; closed?: boolean }
  | { kind: 'trace'; points: P2[]; closed?: boolean }
  | { kind: 'pivot'; joint: string; at: P2; ground?: number }
  | { kind: 'slider'; joint: string; at: P2; angle: number; ground?: boolean }
  | { kind: 'shaft'; joint: string; at: P2; angle: number; ground?: boolean }
  | { kind: 'screw'; joint: string; at: P2; angle: number }
  | { kind: 'contact'; joint: string; at: P2; angle: number };

export interface MechanismState extends Mechanism {
  bodies: Body[];
  joints: Joint[];
  scene: SceneElement[];
  /** Grandeurs calculées à partir de la pose courante. */
  outputs: { label: string; value: number; unit: string }[];
}

export interface ParamDef {
  id: string;
  label: string;
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
  /** Mots reconnus dans un énoncé, sans accent. */
  words: string[];
}

export type Params = Record<string, number>;

export interface Driver {
  symbol: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  /** Tourne sans butée ; sinon le mouvement fait l'aller-retour entre min et max. */
  periodic: boolean;
  /** Vitesse de lecture, en unité par seconde. */
  speed: number;
}

export interface MechanismDef {
  id: string;
  name: string;
  summary: string;
  /** Expressions sans accent qui désignent ce mécanisme dans un énoncé. */
  aliases: string[];
  space: Space;
  params: ParamDef[];
  /** Hypothèse de modélisation à connaître pour lire le résultat. */
  note?: string;
  driver(p: Params): Driver;
  /** Message si les dimensions ne permettent pas l'assemblage, sinon `null`. */
  check(p: Params): string | null;
  at(p: Params, q: number): MechanismState;
  /** Valeurs établies à la main (cours de SI), aux paramètres par défaut. */
  expected: { S: number; L: number; m: number; h: number };
}

export const flat = (v: Vec3): P2 => [v[0], v[1]];

export const mm = (
  id: string,
  label: string,
  symbol: string,
  range: [number, number, number],
  words: string[],
  step = 1,
): ParamDef => ({
  id,
  label,
  symbol,
  unit: 'mm',
  min: range[0],
  max: range[1],
  default: range[2],
  step,
  words,
});

export const FULL_TURN = (label: string, speed = 70): Driver => ({
  symbol: 'θ',
  label,
  unit: '°',
  min: 0,
  max: 360,
  periodic: true,
  speed,
});
