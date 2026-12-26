import * as z from 'zod/mini';

export const MODULE_CATEGORY_IDS = ['calcul', 'conception', 'simulation', 'outils'] as const;
export const ModuleCategorySchema = z.enum(MODULE_CATEGORY_IDS);
export type ModuleCategory = z.infer<typeof ModuleCategorySchema>;

const Meanwhile = z.object({
  text: z.string(),
  path: z.string(),
});

/** Contrat public partagé par le catalogue local, l'API et l'interface. */
export const LabModuleSchema = z.object({
  /** Une seule URL par module. */
  path: z.string(),
  title: z.string(),
  summary: z.string(),
  status: z.enum(['ready', 'soon']),
  milestone: z.string(),
  category: ModuleCategorySchema,
  /** Pour un module à venir : ce que l'on peut déjà faire aujourd'hui. */
  meanwhile: z.optional(Meanwhile),
});
export type LabModule = z.infer<typeof LabModuleSchema>;

export const ModuleCatalogSchema = z.object({
  modules: z.array(LabModuleSchema),
});
export type ModuleCatalog = z.infer<typeof ModuleCatalogSchema>;
