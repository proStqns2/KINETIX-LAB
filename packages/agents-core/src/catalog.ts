import type { NodeKind, Slot } from './schema';

export interface CatalogEntry {
  ref: string;
  kind: NodeKind;
  label: string;
  description: string;
  /** Sous-nœuds indispensables : un agent mal câblé échoue avec un message, il n'improvise pas. */
  requires?: { slot: Slot; refs: string[]; label: string }[];
  /** Vrai si le nœud a besoin du serveur d'IA. */
  server?: boolean;
}

const anyModel = { slot: 'model' as const, refs: ['model.local', 'model.server'], label: 'un modèle' };

export const CATALOG: readonly CatalogEntry[] = [
  {
    ref: 'trigger.prompt',
    kind: 'trigger',
    label: 'Énoncé reçu',
    description: 'Point de départ : un message du chat, un webhook ou le champ de saisie.',
  },
  {
    ref: 'agent.interpreter',
    kind: 'agent',
    label: 'Interprète',
    description: "Reconnaît le mécanisme et lit les dimensions dans l'énoncé.",
    requires: [anyModel, { slot: 'tool', refs: ['tool.library'], label: "l'outil Bibliothèque" }],
  },
  {
    ref: 'agent.kinematics',
    kind: 'agent',
    label: 'Cinématicien',
    description: 'Calcule la mobilité m et l’hyperstatisme h par le rang du système de fermeture.',
    requires: [anyModel, { slot: 'tool', refs: ['tool.solver'], label: "l'outil Solveur SVD" }],
  },
  {
    ref: 'agent.isostatic',
    kind: 'agent',
    label: 'Isostaticien',
    description: 'Cherche des liaisons de remplacement qui annulent h sans changer m.',
    requires: [anyModel, { slot: 'tool', refs: ['tool.isostatic'], label: "l'outil Recherche isostatique" }],
  },
  {
    ref: 'agent.auditor',
    kind: 'agent',
    label: 'Auditeur',
    description: 'Recalcule les mécanismes de référence et compare aux valeurs attendues.',
    requires: [anyModel, { slot: 'tool', refs: ['tool.reference'], label: "l'outil Banc de référence" }],
  },
  {
    ref: 'model.local',
    kind: 'model',
    label: 'Moteur local',
    description: 'Règles déterministes, dans le navigateur. Aucun LLM, aucune clé.',
  },
  {
    ref: 'model.server',
    kind: 'model',
    label: 'IA serveur',
    description: 'Gemini ou API compatible, via /api/ai/spark. Repli local si indisponible.',
    server: true,
  },
  {
    ref: 'memory.session',
    kind: 'memory',
    label: 'Mémoire de session',
    description: 'Garde le dernier modèle : « mets la bielle à 180 mm » modifie le précédent.',
  },
  {
    ref: 'tool.library',
    kind: 'tool',
    label: 'Bibliothèque',
    description: 'Dix mécanismes paramétriques avec leur géométrie.',
  },
  {
    ref: 'tool.solver',
    kind: 'tool',
    label: 'Solveur SVD',
    description: 'Torseurs, cycles indépendants et rang numérique.',
  },
  {
    ref: 'tool.isostatic',
    kind: 'tool',
    label: 'Recherche isostatique',
    description: 'Énumère les remplacements de liaisons et recalcule chacun.',
  },
  {
    ref: 'tool.reference',
    kind: 'tool',
    label: 'Banc de référence',
    description: 'Dix mécanismes dont S, L, m et h sont établis à la main.',
  },
  {
    ref: 'condition.hyperstatic',
    kind: 'condition',
    label: 'h > 0 ?',
    description: "Oriente vers l'une ou l'autre branche selon l'hyperstatisme spatial.",
  },
  {
    ref: 'output.report',
    kind: 'output',
    label: 'Rapport',
    description: 'Assemble le résultat final.',
  },
];

export const catalogEntry = (ref: string): CatalogEntry | undefined => CATALOG.find((c) => c.ref === ref);
