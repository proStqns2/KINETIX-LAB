import * as z from 'zod/mini';
import { DEFAULT_MATERIAL_ID, materialPreset } from './materials';

export type PrimitiveKind = 'box' | 'cylinder' | 'sphere' | 'mesh';
/** Primitives créables à la main ; « mesh » vient uniquement du noyau CSG. */
export type EditablePrimitiveKind = Exclude<PrimitiveKind, 'mesh'>;
export type Vec3 = [number, number, number];

const vector = z.tuple([z.number(), z.number(), z.number()]);
const identifier = z.string().check(z.regex(/^[A-Za-z0-9_-]{1,48}$/));
const color = z.string().check(z.regex(/^#[0-9A-Fa-f]{6}$/));

export const CadDimensionsSchema = z.object({
  width: z.number().check(z.positive()),
  height: z.number().check(z.positive()),
  depth: z.number().check(z.positive()),
  radius: z.number().check(z.positive()),
});

/** Maillage réel produit par le noyau CSG (positions xyz + indices de triangles). */
export const CadMeshSchema = z.object({
  positions: z.array(z.number()).check(z.maxLength(1_200_000)),
  indices: z.array(z.number()).check(z.maxLength(360_000)),
});

export const CadPartSchema = z.object({
  id: identifier,
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(60)),
  kind: z.enum(['box', 'cylinder', 'sphere', 'mesh']),
  position: vector,
  rotation: vector,
  scale: vector,
  color,
  /** Propriétés optionnelles pour lire aussi les modèles CAO antérieurs. */
  dimensions: z.optional(CadDimensionsSchema),
  /** Obligatoire pour `kind: 'mesh'` : géométrie évaluée par le noyau CSG. */
  mesh: z.optional(CadMeshSchema),
  materialId: z.optional(z.string().check(z.minLength(1), z.maxLength(60))),
  densityKgM3: z.optional(z.number().check(z.positive())),
  /** Paramètres PBR optionnels pour conserver la compatibilité des modèles existants. */
  roughness: z.optional(z.number().check(z.gte(0), z.lte(1))),
  metalness: z.optional(z.number().check(z.gte(0), z.lte(1))),
  visible: z.optional(z.boolean()),
  suppressed: z.optional(z.boolean()),
  explode: z.optional(z.number()),
});

export const CadModelSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(80)),
  parts: z.array(CadPartSchema).check(z.maxLength(60)),
});

export type CadPart = z.infer<typeof CadPartSchema>;
export type CadModel = z.infer<typeof CadModelSchema>;

const part = (
  id: string,
  name: string,
  kind: PrimitiveKind,
  position: Vec3,
  rotation: Vec3,
  scale: Vec3,
  color: string,
): CadPart => ({ id, name, kind, position, rotation, scale, color });

/** Un mécanisme de démonstration réel : bâti, manivelle, bielle et piston. */
export const DEFAULT_MODEL: CadModel = {
  name: 'Bielle-manivelle 3D',
  parts: [
    part('bati', 'Bâti', 'box', [0, -1.35, 0], [0, 0, 0], [5.8, 0.35, 3.2], '#64748b'),
    part('arbre', 'Arbre fixe', 'cylinder', [0, 0, 0], [Math.PI / 2, 0, 0], [1.15, 1.15, 0.7], '#94a3b8'),
    part('manivelle', 'Manivelle', 'box', [0.85, 0.45, 0], [0, 0, -0.55], [2.1, 0.28, 0.42], '#f59e0b'),
    part('bielle', 'Bielle', 'box', [2.25, 1.05, 0], [0, 0, -0.28], [3.25, 0.3, 0.38], '#38bdf8'),
    part('piston', 'Piston', 'cylinder', [4.15, 1.55, 0], [0, 0, Math.PI / 2], [1.15, 1.15, 1.5], '#a78bfa'),
    part(
      'axe',
      'Axe de piston',
      'cylinder',
      [4.15, 1.55, 0],
      [Math.PI / 2, 0, 0],
      [0.35, 0.35, 2.1],
      '#e2e8f0',
    ),
  ],
};

export function parseCadModel(input: unknown): CadModel {
  const result = CadModelSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(issue?.message ?? 'Le modèle 3D est invalide.');
  }
  return result.data;
}

export function modelCode(model: CadModel): string {
  return JSON.stringify(model, null, 2);
}

export function createPart(kind: EditablePrimitiveKind, parts: readonly CadPart[]): CadPart {
  const number = parts.length + 1;
  const id = `piece-${number}-${Date.now().toString(36)}`;
  const labels: Record<EditablePrimitiveKind, string> = {
    box: 'Cube',
    cylinder: 'Cylindre',
    sphere: 'Sphère',
  };
  const colors: Record<EditablePrimitiveKind, string> = {
    box: '#38bdf8',
    cylinder: '#f59e0b',
    sphere: '#a78bfa',
  };
  const dimensions =
    kind === 'box'
      ? { width: 40, height: 24, depth: 30, radius: 16 }
      : kind === 'cylinder'
        ? { width: 32, height: 24, depth: 32, radius: 16 }
        : { width: 32, height: 32, depth: 32, radius: 16 };
  const material = materialPreset(DEFAULT_MATERIAL_ID);
  return {
    ...part(id, `${labels[kind]} ${number}`, kind, [0, 0.5, 0], [0, 0, 0], [1, 1, 1], colors[kind]),
    dimensions,
    materialId: material.id,
    densityKgM3: material.densityKgM3,
    roughness: material.roughness,
    metalness: material.metalness,
    visible: true,
    suppressed: false,
    explode: 0,
  };
}

export function modelStats(model: CadModel): { parts: number; vertices: number } {
  return {
    parts: model.parts.length,
    // Nombre de positions Three.js : BoxGeometry(1), CylinderGeometry(32), SphereGeometry(32, 16).
    vertices: model.parts.reduce((total, item) => {
      if (item.mesh) return total + item.mesh.positions.length / 3;
      return total + (item.kind === 'sphere' ? 561 : item.kind === 'cylinder' ? 196 : 24);
    }, 0),
  };
}
