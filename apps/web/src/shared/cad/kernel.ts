import type { Mesh as KernelMesh, Manifold as ManifoldSolid, ManifoldToplevel } from 'manifold-3d';
import type { Vec3 } from './model';

/**
 * Noyau de solides réels (manifold-3d, WASM) : opérations booléennes exactes sur maillages
 * étanches. C’est ce qui distingue une vraie CAO d’un empilement de primitives.
 */
export type SolidOperation = 'union' | 'difference' | 'intersection';

export interface CylinderOptions {
  height: number;
  radiusBottom: number;
  radiusTop: number;
  segments: number;
  center: boolean;
}

export interface SolidMesh {
  positions: Float32Array;
  indices: Uint32Array;
  triangles: number;
  volumeMm3: number;
}

export interface CadKernel {
  cube(size: Vec3, center: boolean): number;
  cylinder(options: CylinderOptions): number;
  sphere(radius: number, segments: number): number;
  transform(handle: number, matrix: readonly number[]): number;
  combine(operation: SolidOperation, handles: readonly number[]): number;
  hull(handles: readonly number[]): number;
  toMesh(handle: number): SolidMesh;
  volume(handle: number): number;
  genus(handle: number): number;
  release(): void;
}

/** Garde-fou : un maillage trop lourd bloque le navigateur et l’export. */
export const MAX_SOLID_TRIANGLES = 120_000;

/** Le WASM est copié dans `public/` par `scripts/copy-kernel-wasm.mjs`. */
const WASM_URL = '/manifold.wasm';

let pending: Promise<CadKernel> | null = null;

type KernelFactory = (options?: { locateFile?: (file: string) => string }) => Promise<ManifoldToplevel>;

/** Charge le noyau une seule fois par page ; `release()` ne libère que les solides. */
export function loadKernel(): Promise<CadKernel> {
  pending ??= instantiate().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

async function instantiate(): Promise<CadKernel> {
  const module = (await import('manifold-3d')) as unknown as { default: KernelFactory };
  const factory = module.default;
  // En navigateur le WASM est servi depuis `public/` ; en Node (Vitest) il est résolu par le paquet.
  const locateFile =
    typeof window === 'undefined' ? undefined : (file: string) => (file.endsWith('.wasm') ? WASM_URL : file);
  const wasm = await factory(locateFile ? { locateFile } : undefined);
  wasm.setup();

  const { Manifold } = wasm;
  const solids = new Map<number, ManifoldSolid>();
  let sequence = 0;

  const keep = (solid: ManifoldSolid): number => {
    sequence += 1;
    solids.set(sequence, solid);
    return sequence;
  };

  const get = (handle: number): ManifoldSolid => {
    const solid = solids.get(handle);
    if (!solid) throw new Error('Solide CSG introuvable ou déjà libéré.');
    return solid;
  };

  const transform = (handle: number, matrix: readonly number[]): number => {
    if (matrix.length !== 16 || matrix.some((value) => !Number.isFinite(value))) {
      throw new Error('Matrice de transformation CSG invalide.');
    }
    return keep(get(handle).transform([...matrix] as unknown as Parameters<ManifoldSolid['transform']>[0]));
  };

  const transformPrimitive = (solid: ManifoldSolid): ManifoldSolid => solid;

  const kernel: CadKernel = {
    cube: (size, center) => {
      const [x, y, z] = size;
      if (!(x > 0 && y > 0 && z > 0)) throw new Error('Les dimensions du cube doivent être positives.');
      return keep(transformPrimitive(Manifold.cube([x, y, z], center)));
    },
    cylinder: ({ height, radiusBottom, radiusTop, segments, center }) => {
      if (!(height > 0 && radiusBottom > 0 && radiusTop > 0)) {
        throw new Error('Les dimensions du cylindre doivent être positives.');
      }
      const sides = Math.min(96, Math.max(8, Math.round(segments)));
      return keep(Manifold.cylinder(height, radiusBottom, radiusTop, sides, center));
    },
    sphere: (radius, segments) => {
      if (!(radius > 0)) throw new Error('Le rayon de la sphère doit être positif.');
      const sides = Math.min(96, Math.max(8, Math.round(segments)));
      return keep(Manifold.sphere(radius, sides));
    },
    transform,
    combine: (operation, handles) => {
      const list = handles.map(get);
      const first = list[0];
      if (!first) throw new Error(`L’opération « ${operation} » attend au moins un solide.`);
      const rest = list.slice(1);
      if (operation === 'union') return keep(rest.length === 0 ? first : Manifold.union(list));
      if (operation === 'difference') {
        if (rest.length === 0) throw new Error('difference attend au moins deux solides.');
        return keep(Manifold.difference(list));
      }
      if (rest.length === 0) throw new Error('intersection attend au moins deux solides.');
      return keep(Manifold.intersection(list));
    },
    hull: (handles) => keep(Manifold.hull(handles.map(get))),
    toMesh: (handle) => {
      const solid = get(handle);
      const mesh: KernelMesh = solid.getMesh();
      const triangles = mesh.numTri;
      if (triangles > MAX_SOLID_TRIANGLES) {
        throw new Error(
          `Le solide CSG produit ${triangles} triangles, au-delà de la limite de ${MAX_SOLID_TRIANGLES}. Réduisez les segments ou simplifiez le script.`,
        );
      }
      const stride = mesh.numProp;
      const count = mesh.vertProperties.length / stride;
      const positions = new Float32Array(count * 3);
      for (let vertex = 0; vertex < count; vertex += 1) {
        positions[vertex * 3] = mesh.vertProperties[vertex * stride] ?? 0;
        positions[vertex * 3 + 1] = mesh.vertProperties[vertex * stride + 1] ?? 0;
        positions[vertex * 3 + 2] = mesh.vertProperties[vertex * stride + 2] ?? 0;
      }
      return {
        positions,
        indices: Uint32Array.from(mesh.triVerts),
        triangles,
        volumeMm3: Math.abs(solid.volume()),
      };
    },
    volume: (handle) => Math.abs(get(handle).volume()),
    genus: (handle) => get(handle).genus(),
    release: () => {
      for (const solid of solids.values()) solid.delete();
      solids.clear();
    },
  };
  return kernel;
}
