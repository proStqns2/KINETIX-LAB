import { describe, expect, it } from 'vitest';
import { computeCadMetrics, toGltf, toObj, toStl } from './geometry';
import { DEFAULT_MODEL, parseCadModel } from './model';

const box = parseCadModel({
  name: 'Bloc de test',
  parts: [
    {
      id: 'bloc',
      name: 'Bloc',
      kind: 'box',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      color: '#ffffff',
      dimensions: { width: 2, height: 4, depth: 6, radius: 1 },
      densityKgM3: 1_000_000_000,
    },
  ],
});

describe('maillage CAO déterministe', () => {
  it('calcule le volume, la surface et la masse d’un cube rectangulaire', () => {
    const metrics = computeCadMetrics(box);
    expect(metrics.triangles).toBe(12);
    expect(metrics.volumeMm3).toBeCloseTo(48, 8);
    expect(metrics.surfaceAreaMm2).toBeCloseTo(88, 8);
    expect(metrics.massKg).toBeCloseTo(48, 8);
    expect(metrics.boundaryEdges).toBe(0);
  });

  it('reprend les paramètres PBR dans le glTF', () => {
    const first = box.parts[0];
    if (!first) throw new Error('Pièce de test absente');
    const gltf = JSON.parse(toGltf({ ...box, parts: [{ ...first, roughness: 0.7, metalness: 0.2 }] })) as {
      materials: Array<{ pbrMetallicRoughness: { roughnessFactor: number; metallicFactor: number } }>;
    };
    expect(gltf.materials[0]?.pbrMetallicRoughness.roughnessFactor).toBe(0.7);
    expect(gltf.materials[0]?.pbrMetallicRoughness.metallicFactor).toBe(0.2);
  });

  it('exclut les pièces masquées et produit les trois exports non vides', () => {
    const first = box.parts[0];
    if (!first) throw new Error('Pièce de test absente');
    const hidden = { ...box, parts: [{ ...first, visible: false }] };
    expect(computeCadMetrics(hidden).triangles).toBe(0);
    expect(toStl(box)).toContain('facet normal');
    expect(toStl(box)).toContain('endsolid');
    expect(toObj(box)).toContain('o bloc');
    expect(toObj(box)).toContain('f 1 2 3');
    const gltf = JSON.parse(toGltf(box)) as {
      asset: { version: string };
      meshes: unknown[];
      buffers: Array<{ uri: string }>;
    };
    expect(gltf.asset.version).toBe('2.0');
    expect(gltf.meshes).toHaveLength(1);
    expect(gltf.buffers[0]?.uri).toContain('base64,');
    expect(DEFAULT_MODEL.parts.length).toBeGreaterThan(0);
  });
});
