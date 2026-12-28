import {
  defaultParams,
  findMechanism,
  type MechanismDef,
  type MechanismState,
  type P2,
  type Params,
} from '@kinetix/domain-kinematics';
import type { MechanismSpec } from '@kinetix/spark-core';
import { definitionFromSpec } from '@kinetix/spark-core/spec-model';
import { z } from 'zod/mini';
import { type CadModel, type CadPart, CadPartSchema, type PrimitiveKind, parseCadModel } from './model';

export const CadMechanismInputSchema = z.object({
  mechanismId: z.string().check(z.minLength(1), z.maxLength(80)),
  params: z.record(z.string(), z.number()),
  thetaDeg: z.optional(z.number()),
});

const distance = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

function barPart(
  element: Extract<import('@kinetix/domain-kinematics').SceneElement, { kind: 'bar' | 'outline' }>,
  index: number,
): CadPart | null {
  const points = element.points;
  const first = points[0];
  if (!first) return null;
  const second = points.find((point) => distance(first, point) > 1) ?? points[1];
  if (!second) return null;
  const length = distance(first, second);
  const center: [number, number] = [(first[0] + second[0]) / 2, (first[1] + second[1]) / 2];
  const angle = Math.atan2(second[1] - first[1], second[0] - first[0]);
  return CadPartSchema.parse({
    id: `scene-${index}`,
    name: `${element.kind === 'bar' ? 'Bielle' : 'Contour'} ${index + 1}`,
    kind: 'box' satisfies PrimitiveKind,
    position: [center[0], center[1], 0],
    rotation: [0, 0, element.kind === 'bar' ? angle : 0],
    scale: [1, 1, 1],
    color: element.kind === 'bar' ? '#38bdf8' : '#94a3b8',
    dimensions:
      element.kind === 'bar'
        ? { width: Math.max(1, length), height: 8, depth: 12, radius: 4 }
        : { width: Math.max(1, length), height: 8, depth: 12, radius: 4 },
    materialId: 'acier-s235',
    densityKgM3: 7850,
    visible: true,
    suppressed: false,
    explode: index * 0.75,
  });
}

/** Adapte une scène cinématique en primitives CAO paramétriques validées par Zod. */
export function cadModelFromMechanism(def: MechanismDef, params: Params, thetaDeg?: number): CadModel {
  const driver = def.driver(params);
  const problem = def.check(params);
  if (problem) throw new Error(problem);
  const q = thetaDeg === undefined ? driver.min : Math.min(driver.max, Math.max(driver.min, thetaDeg));
  return cadModelFromState(def.at(params, q), `${def.name} · θ₁ ${q}`);
}

/**
 * Construit un modèle CAO 3D réel à partir d'un `MechanismSpec` produit par l'IA.
 * La scène du spec est interprétée exactement comme celle d'un mécanisme de
 * bibliothèque : chaque solide devient une bielle/contour, chaque liaison un
 * pivot. Le maillage est donc calculé, pas simulé.
 */
export function cadModelFromSpec(spec: MechanismSpec): CadModel {
  const def = definitionFromSpec(spec);
  return cadModelFromState(def.at({}, 0), `${spec.name} · modèle IA`);
}

/** Boucle commune : scène cinématique → primitives CAO, puis validation Zod stricte. */
function cadModelFromState(state: MechanismState, name: string): CadModel {
  const parts: CadPart[] = [];
  state.scene.forEach((element, index) => {
    if (element.kind === 'bar' || element.kind === 'outline') {
      const part = barPart(element, index);
      if (part) parts.push(part);
      return;
    }
    if (element.kind === 'disc') {
      parts.push(
        CadPartSchema.parse({
          id: `scene-${index}`,
          name: `Disque ${index + 1}`,
          kind: 'cylinder',
          position: [element.center[0], element.center[1], 0],
          rotation: [Math.PI / 2, 0, 0],
          scale: [1, 1, 1],
          color: '#f59e0b',
          dimensions: {
            width: element.radius * 2,
            height: 12,
            depth: element.radius * 2,
            radius: element.radius,
          },
          materialId: 'aluminium-6061',
          densityKgM3: 2700,
          visible: true,
          suppressed: false,
          explode: index * 0.75,
        }),
      );
      return;
    }
    if ('at' in element) {
      parts.push(
        CadPartSchema.parse({
          id: `scene-${index}`,
          name: `Liaison ${element.joint}`,
          kind: 'cylinder',
          position: [element.at[0], element.at[1], 0],
          rotation: [Math.PI / 2, 0, 0],
          scale: [1, 1, 1],
          color: '#a78bfa',
          dimensions: { width: 10, height: 16, depth: 10, radius: 5 },
          materialId: 'inox-304',
          densityKgM3: 8000,
          visible: true,
          suppressed: false,
          explode: index * 0.75,
        }),
      );
    }
  });
  return parseCadModel({ name, parts });
}

/** Lit une adresse SI-Spark sans conserver de clés inconnues dans les paramètres. */
export function cadModelFromSearch(raw: Record<string, unknown>): CadModel {
  const mechanismId = typeof raw.m === 'string' ? raw.m : '';
  const def = findMechanism(mechanismId);
  if (!def) throw new Error(`Mécanisme CAO inconnu : ${mechanismId || 'absent'}.`);
  const params = { ...defaultParams(def) };
  for (const parameter of def.params) {
    const value = Number(raw[parameter.id]);
    if (raw[parameter.id] !== undefined && Number.isFinite(value)) params[parameter.id] = value;
  }
  const thetaDeg = raw.theta === undefined ? undefined : Number(raw.theta);
  return cadModelFromMechanism(
    def,
    params,
    thetaDeg === undefined || !Number.isFinite(thetaDeg) ? undefined : thetaDeg,
  );
}

export function parseCadMechanismInput(input: unknown): {
  def: MechanismDef;
  params: Params;
  thetaDeg?: number;
} {
  const parsed = CadMechanismInputSchema.parse(input);
  const def = findMechanism(parsed.mechanismId);
  if (!def) throw new Error(`Mécanisme CAO inconnu : ${parsed.mechanismId}.`);
  return { def, params: parsed.params, thetaDeg: parsed.thetaDeg };
}
