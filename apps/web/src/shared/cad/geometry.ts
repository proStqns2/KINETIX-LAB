import { MATERIAL_DENSITIES } from './materials';
import type { CadModel, CadPart, Vec3 } from './model';

export { MATERIAL_DENSITIES } from './materials';

export type Triangle = readonly [Vec3, Vec3, Vec3];

export interface CadMetrics {
  triangles: number;
  vertices: number;
  volumeMm3: number;
  surfaceAreaMm2: number;
  massKg: number;
  boundsMm: Vec3;
  boundaryEdges: number;
  nonManifoldEdges: number;
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, n: number): Vec3 => [a[0] * n, a[1] * n, a[2] * n];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const length = (a: Vec3): number => Math.hypot(...a);
const component = (values: readonly number[], axis: number): number => {
  const value = values[axis];
  if (value === undefined) throw new Error(`Axe ${axis} absent du vecteur.`);
  return value;
};
const normal = (a: Vec3): Vec3 => {
  const n = length(a);
  return n > 1e-12 ? mul(a, 1 / n) : [0, 0, 0];
};

function rotate(point: Vec3, rotation: Vec3): Vec3 {
  let [x, y, z] = point;
  const [rx, ry, rz] = rotation;
  let c = Math.cos(rx);
  let s = Math.sin(rx);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(ry);
  s = Math.sin(ry);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rz);
  s = Math.sin(rz);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
}

function boxTriangles(part: CadPart): Triangle[] {
  const d = part.dimensions;
  const x = (d?.width ?? 1) / 2;
  const y = (d?.height ?? 1) / 2;
  const z = (d?.depth ?? 1) / 2;
  const v: Vec3[] = [
    [-x, -y, -z],
    [x, -y, -z],
    [x, y, -z],
    [-x, y, -z],
    [-x, -y, z],
    [x, -y, z],
    [x, y, z],
    [-x, y, z],
  ];
  const faces: ReadonlyArray<readonly [number, number, number]> = [
    [0, 2, 1],
    [0, 3, 2],
    [4, 5, 6],
    [4, 6, 7],
    [0, 1, 5],
    [0, 5, 4],
    [3, 7, 6],
    [3, 6, 2],
    [0, 4, 7],
    [0, 7, 3],
    [1, 2, 6],
    [1, 6, 5],
  ];
  const vertex = (index: number): Vec3 => {
    const point = v[index];
    if (!point) throw new Error(`Sommet ${index} absent du pavé.`);
    return point;
  };
  return faces.map(([a, b, c]) => [vertex(a), vertex(b), vertex(c)]);
}

function cylinderTriangles(part: CadPart): Triangle[] {
  const d = part.dimensions;
  const radius = d?.radius ?? 0.5;
  const height = d?.height ?? 1;
  const segments = 32;
  const result: Triangle[] = [];
  const point = (ring: number, index: number): Vec3 => {
    const angle = (index / segments) * Math.PI * 2;
    return [radius * Math.cos(angle), (ring * height) / 2, radius * Math.sin(angle)];
  };
  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    const a = point(-1, i);
    const b = point(-1, next);
    const c = point(1, next);
    const d = point(1, i);
    result.push([a, b, c], [a, c, d]);
    result.push([[0, -height / 2, 0], b, a], [[0, height / 2, 0], d, c]);
  }
  return result;
}

function sphereTriangles(part: CadPart): Triangle[] {
  const radius = part.dimensions?.radius ?? 0.5;
  const segments = 24;
  const rings = 12;
  const result: Triangle[] = [];
  const point = (ring: number, segment: number): Vec3 => {
    const phi = (ring / rings) * Math.PI;
    const theta = (segment / segments) * Math.PI * 2;
    return [
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    ];
  };
  for (let ring = 0; ring < rings; ring += 1) {
    for (let segment = 0; segment < segments; segment += 1) {
      const next = (segment + 1) % segments;
      const a = point(ring, segment);
      const b = point(ring, next);
      const c = point(ring + 1, next);
      const d = point(ring + 1, segment);
      if (ring !== 0) result.push([a, b, d]);
      if (ring !== rings - 1) result.push([b, c, d]);
    }
  }
  return result;
}

/** Triangles d’un solide CSG déjà évalué : la géométrie est le résultat exact des booléens. */
function meshTriangles(part: CadPart): Triangle[] {
  const mesh = part.mesh;
  if (!mesh) throw new Error(`La pièce « ${part.name} » n’a pas de maillage CSG.`);
  const { positions, indices } = mesh;
  const vertices = Math.floor(positions.length / 3);
  const triangles: Triangle[] = [];
  for (let index = 0; index + 2 < indices.length; index += 3) {
    const corners = [indices[index], indices[index + 1], indices[index + 2]].map((raw) => {
      const vertex = raw ?? -1;
      if (!Number.isInteger(vertex) || vertex < 0 || vertex >= vertices) {
        throw new Error(`Indice de sommet CSG hors limites dans « ${part.name} ».`);
      }
      return [
        positions[vertex * 3] ?? 0,
        positions[vertex * 3 + 1] ?? 0,
        positions[vertex * 3 + 2] ?? 0,
      ] as Vec3;
    });
    const [a, b, c] = corners as [Vec3, Vec3, Vec3];
    triangles.push([a, b, c] as unknown as Triangle);
  }
  if (triangles.length === 0) throw new Error(`Le solide CSG « ${part.name} » est vide.`);
  return triangles;
}

/** Triangles locaux avant transformation ; les dimensions sont en millimètres. */
export function localTriangles(part: CadPart): Triangle[] {
  if (part.kind === 'mesh' || part.mesh) return meshTriangles(part);
  if (part.kind === 'box') return boxTriangles(part);
  if (part.kind === 'cylinder') return cylinderTriangles(part);
  return sphereTriangles(part);
}

export function transformedTriangles(part: CadPart, offset: Vec3 = [0, 0, 0]): Triangle[] {
  return localTriangles(part).map(
    (triangle) =>
      triangle.map((point) => {
        const scaled: Vec3 = [point[0] * part.scale[0], point[1] * part.scale[1], point[2] * part.scale[2]];
        return add(add(rotate(scaled, part.rotation), part.position), offset);
      }) as unknown as Triangle,
  );
}

export function modelTriangles(
  model: CadModel,
  exploded = false,
): Array<{ part: CadPart; triangles: Triangle[] }> {
  return model.parts.flatMap((part, index) => {
    if (part.visible === false || part.suppressed === true) return [];
    const offset: Vec3 = exploded ? [part.explode || index * 0.75, 0, 0] : [0, 0, 0];
    return [{ part, triangles: transformedTriangles(part, offset) }];
  });
}

const edgeKey = (a: Vec3, b: Vec3): string => {
  const point = (p: Vec3) => p.map((value) => Math.round(value * 1e5)).join(',');
  const left = point(a);
  const right = point(b);
  return left < right ? `${left}|${right}` : `${right}|${left}`;
};

/** Mesures géométriques réelles, pas une estimation de volume par boîte englobante. */
export function computeCadMetrics(model: CadModel, exploded = false): CadMetrics {
  const meshes = modelTriangles(model, exploded);
  const edgeCounts = new Map<string, number>();
  let volumeMm3 = 0;
  let surfaceAreaMm2 = 0;
  let massKg = 0;
  let vertices = 0;
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const { part, triangles } of meshes) {
    let signedVolume = 0;
    const density = part.densityKgM3 ?? MATERIAL_DENSITIES[part.materialId ?? ''] ?? 2700;
    for (const [a, b, c] of triangles) {
      const crossProduct = cross(sub(b, a), sub(c, a));
      surfaceAreaMm2 += length(crossProduct) / 2;
      signedVolume += dot(a, crossProduct) / 6;
      vertices += 3;
      for (const point of [a, b, c]) {
        for (let axis = 0; axis < 3; axis += 1) {
          min[axis] = Math.min(component(min, axis), point[axis] ?? 0);
          max[axis] = Math.max(component(max, axis), point[axis] ?? 0);
        }
      }
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ] as const) {
        const key = edgeKey(p, q);
        edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
      }
    }
    volumeMm3 += Math.abs(signedVolume);
    massKg += Math.abs(signedVolume) * density * 1e-9;
  }
  const counts = [...edgeCounts.values()];
  return {
    triangles: meshes.reduce((total, mesh) => total + mesh.triangles.length, 0),
    vertices,
    volumeMm3,
    surfaceAreaMm2,
    massKg,
    boundsMm:
      meshes.length === 0
        ? [0, 0, 0]
        : [
            component(max, 0) - component(min, 0),
            component(max, 1) - component(min, 1),
            component(max, 2) - component(min, 2),
          ],
    boundaryEdges: counts.filter((count) => count === 1).length,
    nonManifoldEdges: counts.filter((count) => count > 2).length,
  };
}

const number = (value: number): string =>
  Number.isFinite(value) ? value.toFixed(6).replace(/\.?0+$/, '') : '0';

/** STL ASCII avec normales recalculées depuis chaque triangle transformé. */
export function toStl(model: CadModel, exploded = false): string {
  const name = model.name.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80) || 'kinetix';
  const lines = [`solid ${name}`];
  for (const { triangles } of modelTriangles(model, exploded)) {
    for (const [a, b, c] of triangles) {
      const n = normal(cross(sub(b, a), sub(c, a)));
      lines.push(` facet normal ${n.map(number).join(' ')}`, '  outer loop');
      for (const point of [a, b, c]) lines.push(`   vertex ${point.map(number).join(' ')}`);
      lines.push('  endloop', ' endfacet');
    }
  }
  lines.push(`endsolid ${name}`);
  return `${lines.join('\n')}\n`;
}

/** OBJ avec un objet par pièce et des indices 1-based. */
export function toObj(model: CadModel, exploded = false): string {
  const lines = [`# ${model.name} — unités mm`];
  let offset = 1;
  for (const { part, triangles } of modelTriangles(model, exploded)) {
    lines.push(`o ${part.id}`);
    for (const triangle of triangles)
      for (const point of triangle) lines.push(`v ${point.map(number).join(' ')}`);
    for (let index = 0; index < triangles.length; index += 1) {
      lines.push(`f ${offset + index * 3} ${offset + index * 3 + 1} ${offset + index * 3 + 2}`);
    }
    offset += triangles.length * 3;
  }
  return `${lines.join('\n')}\n`;
}

function base64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

const color = (hex: string): [number, number, number] => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
};

/** glTF 2.0 autonome : buffer binaire embarqué, géométrie réellement transformée. */
export function toGltf(model: CadModel, exploded = false): string {
  const bytes: number[] = [];
  const bufferViews: unknown[] = [];
  const accessors: unknown[] = [];
  const meshes: unknown[] = [];
  const nodes: unknown[] = [];
  const materials: unknown[] = [];
  const append = (
    values: number[],
    componentType: 5125 | 5126,
    type: 'VEC3' | 'SCALAR',
    target: number,
    minMax = false,
  ): number => {
    const start = bytes.length;
    const buffer = new ArrayBuffer(values.length * 4);
    const view = new DataView(buffer);
    values.forEach((value, index) => {
      if (componentType === 5126) view.setFloat32(index * 4, value, true);
      else view.setUint32(index * 4, value, true);
    });
    bytes.push(...new Uint8Array(buffer));
    bufferViews.push({ buffer: 0, byteOffset: start, byteLength: values.length * 4, target });
    const accessor: Record<string, unknown> = {
      bufferView: bufferViews.length - 1,
      componentType,
      count: type === 'VEC3' ? values.length / 3 : values.length,
      type,
    };
    if (minMax) {
      const points = Array.from({ length: values.length / 3 }, (_, index) =>
        values.slice(index * 3, index * 3 + 3),
      );
      accessor.min = [0, 1, 2].map((axis) => Math.min(...points.map((point) => component(point, axis))));
      accessor.max = [0, 1, 2].map((axis) => Math.max(...points.map((point) => component(point, axis))));
    }
    accessors.push(accessor);
    return accessors.length - 1;
  };
  for (const { part, triangles } of modelTriangles(model, exploded)) {
    const positions = triangles.flatMap((triangle) => triangle.flat());
    const indices = triangles.flatMap((_, index) => [index * 3, index * 3 + 1, index * 3 + 2]);
    const position = append(positions, 5126, 'VEC3', 34962, true);
    const index = append(indices, 5125, 'SCALAR', 34963);
    const material =
      materials.push({
        pbrMetallicRoughness: {
          baseColorFactor: [...color(part.color), 1],
          metallicFactor: part.metalness ?? 0.28,
          roughnessFactor: part.roughness ?? 0.32,
        },
      }) - 1;
    meshes.push({
      name: part.name,
      primitives: [{ attributes: { POSITION: position }, indices: index, material }],
    });
    nodes.push({ name: part.name, mesh: meshes.length - 1 });
  }
  const document = {
    asset: { version: '2.0', generator: 'KINETIX LAB · maillage paramétrique' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, index) => index) }],
    nodes,
    meshes,
    materials,
    buffers: [
      {
        byteLength: bytes.length,
        uri: `data:application/octet-stream;base64,${base64(new Uint8Array(bytes))}`,
      },
    ],
    bufferViews,
    accessors,
  };
  return JSON.stringify(document, null, 2);
}
