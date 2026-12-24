import { Matrix, nullspace } from './linalg';
import { cross, orthoBasis, scale, unit, type Vec3 } from './vec';

export type JointType =
  | 'encastrement'
  | 'pivot'
  | 'glissiere'
  | 'helicoidale'
  | 'pivot-glissant'
  | 'spherique-doigt'
  | 'rotule'
  | 'appui-plan'
  | 'lineaire-annulaire'
  | 'lineaire-rectiligne'
  | 'ponctuelle';

export interface JointInfo {
  label: string;
  /** Rôle du vecteur `axis` dans la définition de la liaison. */
  axisRole: string;
  /** Degrés de liberté dans l'espace. */
  dof: number;
}

export const JOINTS: Record<JointType, JointInfo> = {
  encastrement: { label: 'Encastrement', axisRole: 'aucun', dof: 0 },
  pivot: { label: 'Pivot', axisRole: 'axe de rotation', dof: 1 },
  glissiere: { label: 'Glissière', axisRole: 'direction de translation', dof: 1 },
  helicoidale: { label: 'Hélicoïdale', axisRole: 'axe du filetage', dof: 1 },
  'pivot-glissant': { label: 'Pivot glissant', axisRole: 'axe commun', dof: 2 },
  'spherique-doigt': { label: 'Sphérique à doigt', axisRole: 'rotation bloquée', dof: 2 },
  rotule: { label: 'Rotule', axisRole: 'aucun (centre)', dof: 3 },
  'appui-plan': { label: 'Appui plan', axisRole: 'normale au plan', dof: 3 },
  'lineaire-annulaire': { label: 'Linéaire annulaire', axisRole: 'axe du cylindre', dof: 4 },
  'lineaire-rectiligne': { label: 'Linéaire rectiligne', axisRole: 'normale au contact', dof: 4 },
  ponctuelle: { label: 'Ponctuelle', axisRole: 'normale au contact', dof: 5 },
};

export interface Joint {
  id: string;
  type: JointType;
  /** Solides reliés (identifiants). */
  bodies: readonly [string, string];
  point: Vec3;
  axis: Vec3;
  /** Direction de la ligne de contact, pour la linéaire rectiligne uniquement. */
  line?: Vec3;
  /** Pas en mm/tour, pour l'hélicoïdale uniquement. */
  pitch?: number;
  /** Nom d'usage quand la liaison modélise un composant (engrenage, courroie…). */
  name?: string;
}

/** Torseur cinématique réduit à l'origine : [ωx, ωy, ωz, vx, vy, vz]. */
type Twist = Float64Array;

const rotation = (w: Vec3, p: Vec3): Twist => Float64Array.from([...w, ...cross(p, w)]);
const translation = (v: Vec3): Twist => Float64Array.from([0, 0, 0, ...v]);

/**
 * Base des mouvements relatifs autorisés par la liaison (6 × ddl).
 * Les longueurs sont divisées par `length` pour que rotations et translations aient le même ordre
 * de grandeur : sans cela, le rang numérique dépendrait de l'unité choisie.
 */
export function freedom(joint: Joint, length: number): Matrix {
  const p = scale(joint.point, 1 / length);
  const u = joint.type === 'encastrement' || joint.type === 'rotule' ? joint.axis : unit(joint.axis);
  return Matrix.fromColumns(6, twists(joint, p, u, length));
}

function twists(joint: Joint, p: Vec3, u: Vec3, length: number): Twist[] {
  const rotations = () => [rotation([1, 0, 0], p), rotation([0, 1, 0], p), rotation([0, 0, 1], p)];
  switch (joint.type) {
    case 'encastrement':
      return [];
    case 'pivot':
      return [rotation(u, p)];
    case 'glissiere':
      return [translation(u)];
    case 'helicoidale': {
      if (!joint.pitch) throw new Error(`Liaison ${joint.id} : le pas est obligatoire.`);
      const r = rotation(u, p);
      const t = translation(scale(u, joint.pitch / (2 * Math.PI * length)));
      return [r.map((v, i) => v + (t[i] as number))];
    }
    case 'pivot-glissant':
      return [rotation(u, p), translation(u)];
    case 'spherique-doigt': {
      const [a, b] = orthoBasis(u);
      return [rotation(a, p), rotation(b, p)];
    }
    case 'rotule':
      return rotations();
    case 'appui-plan': {
      const [a, b] = orthoBasis(u);
      return [rotation(u, p), translation(a), translation(b)];
    }
    case 'lineaire-annulaire':
      return [...rotations(), translation(u)];
    case 'lineaire-rectiligne': {
      const line = unit(joint.line ?? orthoBasis(u)[0]);
      return [rotation(line, p), rotation(u, p), translation(line), translation(cross(u, line))];
    }
    case 'ponctuelle': {
      const [a, b] = orthoBasis(u);
      return [...rotations(), translation(a), translation(b)];
    }
  }
}

/** Lignes hors plan (ωx, ωy, vz) et dans le plan (ωz, vx, vy) pour un mécanisme de plan (x, y). */
const OUT_OF_PLANE = [0, 1, 5];
const IN_PLANE = [2, 3, 4];

const pickRows = (m: Matrix, rows: number[]): Matrix =>
  Matrix.fromColumns(
    rows.length,
    Array.from({ length: m.cols }, (_, c) => rows.map((r) => m.get(r, c))),
  );

/** Mouvements de la liaison compatibles avec un mouvement plan (3 × ddl plan). */
export function planarFreedom(joint: Joint, length: number): Matrix {
  const f = freedom(joint, length);
  if (f.cols === 0) return new Matrix(3, 0);
  return pickRows(f, IN_PLANE).multiply(nullspace(pickRows(f, OUT_OF_PLANE)));
}
