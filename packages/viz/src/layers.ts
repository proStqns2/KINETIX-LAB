export const LAYER_IDS = ['solides', 'liaisons', 'axes', 'classes', 'cotes', 'cartouche', 'traces'] as const;
export type LayerId = (typeof LAYER_IDS)[number];
export type ProjectionKind = 'face' | 'dessus' | 'droite' | 'iso';
export type LayerVisibility = Record<LayerId, boolean>;
export const DEFAULT_LAYERS: LayerVisibility = {
  solides: true,
  liaisons: true,
  axes: true,
  classes: true,
  cotes: true,
  cartouche: true,
  traces: true,
};
