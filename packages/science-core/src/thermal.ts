import { type THERMAL_MATERIAL_IDS, type ThermalLayer, type ThermalSpec, ThermalSpecSchema } from './schemas';

export type ThermalMaterialId = (typeof THERMAL_MATERIAL_IDS)[number];

export interface ThermalMaterial {
  id: ThermalMaterialId;
  name: string;
  /** Conductivité thermique λ, en W/(m·K). */
  conductivity: number;
}

export const THERMAL_MATERIALS: readonly ThermalMaterial[] = [
  { id: 'glass-wool', name: 'Laine de verre', conductivity: 0.04 },
  { id: 'polystyrene', name: 'Polystyrène expansé', conductivity: 0.033 },
  { id: 'cork', name: 'Liège', conductivity: 0.045 },
  { id: 'wood', name: 'Bois (aulne)', conductivity: 0.12 },
  { id: 'brick', name: 'Brique pleine', conductivity: 0.72 },
  { id: 'concrete', name: 'Béton', conductivity: 1.7 },
  { id: 'glass', name: 'Verre', conductivity: 1.05 },
  { id: 'steel', name: 'Acier', conductivity: 50 },
];

/** Construction par défaut : un mur de béton, de l’intérieur vers l’extérieur. */
export const DEFAULT_LAYERS: readonly ThermalLayer[] = [
  { material: 'concrete', conductivity: 1.7, thickness: 0.2, label: 'Béton' },
];

export interface ThermalSample {
  /** Position depuis l’intérieur, en m. */
  x: number;
  /** Température moyenne de la couche en x, en °C. */
  temperature: number;
}

export interface ThermalAnalysis {
  spec: ThermalSpec;
  layers: ThermalLayer[];
  /** Résistance thermique totale, en (m²·K)/W. */
  totalResistance: number;
  /** Conductance U = 1/R, en W/(m²·K). */
  uValue: number;
  /** Flux de chaleur vers l’extérieur, en W. */
  flux: number;
  /** Température intérieure surfacique (paroi intérieure), en °C. */
  insideSurfaceTemp: number;
  /** Température extérieure surfacique (paroi extérieure), en °C. */
  outsideSurfaceTemp: number;
  /** Chute de température par couche, en °C. */
  drops: { label: string; conductivity: number; thickness: number; drop: number }[];
  /** Courbe de température dans la paroi, échantillonnée. */
  samples: ThermalSample[];
  steps: string[];
}

function surfaceResistance(exchange: number): number {
  if (!(exchange > 0)) throw new Error('Le coefficient d’échange doit être strictement positif.');
  return 1 / exchange;
}

/** Conduction stationnaire travers une paroi multicouche, lois de Fourier et Newton. */
export function analyseThermique(input: ThermalSpec): ThermalAnalysis {
  const spec = ThermalSpecSchema.parse(input);
  const layers = spec.layers.map((layer) => ({ ...layer }));

  const resistances = [surfaceResistance(spec.insideExchange), surfaceResistance(spec.outsideExchange)];
  const drops: ThermalAnalysis['drops'] = [];
  for (const layer of layers) {
    if (!(layer.conductivity > 0))
      throw new Error(`La conductivité de « ${layer.label} » doit être positive.`);
    if (!(layer.thickness > 0)) throw new Error(`L’épaisseur de « ${layer.label} » doit être positive.`);
    resistances.push(layer.thickness / layer.conductivity);
  }
  const totalResistance = resistances.reduce((total, resistance) => total + resistance, 0);
  const flux = ((spec.insideTemp - spec.outsideTemp) * spec.surface) / totalResistance;
  const insideSurfaceTemp = spec.insideTemp - (flux / spec.insideExchange) * (1 / spec.surface);
  const outsideSurfaceTemp = spec.outsideTemp + (flux / spec.outsideExchange) * (1 / spec.surface);

  const totalDrop = insideSurfaceTemp - outsideSurfaceTemp;
  for (const layer of layers) {
    const drop = (totalDrop * (layer.thickness / layer.conductivity)) / totalResistance;
    drops.push({ label: layer.label, conductivity: layer.conductivity, thickness: layer.thickness, drop });
  }

  const samples: ThermalSample[] = [];
  for (const layer of layers) {
    const steps = Math.max(2, Math.ceil((layer.thickness / 0.001) * 20));
    const layerDrop =
      drops.find((entry) => entry.label === layer.label)?.drop ??
      (totalDrop * (layer.thickness / layer.conductivity)) / totalResistance;
    for (let index = 0; index < steps; index += 1) {
      const ratio = index / (steps - 1);
      const x = (samples.at(-1)?.x ?? 0) + ratio * layer.thickness;
      samples.push({ x, temperature: insideSurfaceTemp - layerDrop * ratio });
    }
  }
  if (samples.length === 0) {
    samples.push({ x: 0, temperature: insideSurfaceTemp });
  }

  return {
    spec,
    layers,
    totalResistance,
    uValue: 1 / totalResistance,
    flux,
    insideSurfaceTemp,
    outsideSurfaceTemp,
    drops,
    samples,
    steps: [
      `Résistances d’échange : Ri = 1/hᵢ = ${(1 / spec.insideExchange).toFixed(6)}, Re = 1/hₑ = ${(1 / spec.outsideExchange).toFixed(6)} (m²·K)/W.`,
      ...layers.map(
        (layer) =>
          `Résistance de « ${layer.label} » : R = e/λ = ${layer.thickness} / ${layer.conductivity} = ${(layer.thickness / layer.conductivity).toFixed(6)} (m²·K)/W.`,
      ),
      `Résistance totale : Rt = ${totalResistance.toFixed(6)} (m²·K)/W.`,
      `Conductance : U = 1/Rt = ${(1 / totalResistance).toFixed(6)} W/(m²·K).`,
      `Flux de chaleur : Φ = S·ΔT/Rt = ${flux.toExponential(6)} W.`,
      `Température surfacique intérieure : Tsi = ${insideSurfaceTemp.toFixed(3)} °C ; extérieure : Tse = ${outsideSurfaceTemp.toFixed(3)} °C.`,
    ],
  };
}
