export interface CadMaterialPreset {
  id: string;
  label: string;
  color: string;
  densityKgM3: number;
  roughness: number;
  metalness: number;
}

/**
 * Presets PBR inspirés des matériaux Principled BSDF de Blender.
 * Les valeurs sont originales : aucun code source Blender n'est copié.
 */
export const MATERIAL_PRESETS: readonly CadMaterialPreset[] = [
  {
    id: 'aluminium-6061',
    label: 'Aluminium 6061',
    color: '#94a3b8',
    densityKgM3: 2700,
    roughness: 0.28,
    metalness: 0.85,
  },
  {
    id: 'acier-s235',
    label: 'Acier S235',
    color: '#64748b',
    densityKgM3: 7850,
    roughness: 0.36,
    metalness: 0.9,
  },
  {
    id: 'inox-304',
    label: 'Inox 304',
    color: '#cbd5e1',
    densityKgM3: 8000,
    roughness: 0.22,
    metalness: 0.95,
  },
  {
    id: 'titane',
    label: 'Titane',
    color: '#a8a29e',
    densityKgM3: 4430,
    roughness: 0.4,
    metalness: 0.8,
  },
  {
    id: 'carbone',
    label: 'Fibre de carbone',
    color: '#27272a',
    densityKgM3: 1600,
    roughness: 0.55,
    metalness: 0.35,
  },
  {
    id: 'abs',
    label: 'ABS',
    color: '#f59e0b',
    densityKgM3: 1040,
    roughness: 0.65,
    metalness: 0.05,
  },
];

export const DEFAULT_MATERIAL_ID = 'aluminium-6061';

export const MATERIAL_DENSITIES: Readonly<Record<string, number>> = {
  'aluminium-6061': 2700,
  'acier-s235': 7850,
  'inox-304': 8000,
  titane: 4430,
  carbone: 1600,
  abs: 1040,
};

export function materialPreset(id: string | undefined): CadMaterialPreset {
  const fallback = MATERIAL_PRESETS[0];
  if (!fallback) throw new Error('Le catalogue de matériaux est vide.');
  return MATERIAL_PRESETS.find((preset) => preset.id === id) ?? fallback;
}
