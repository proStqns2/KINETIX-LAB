import { catalogEntry, type NodeKind } from '@kinetix/agents-core';
import { Bot, Cpu, Database, FileText, GitBranch, type LucideIcon, Plug, Wrench, Zap } from 'lucide-react';

/** Icônes et noms des familles de nœuds, sans dépendre de React Flow. */
export const ICONS: Record<NodeKind, LucideIcon> = {
  trigger: Zap,
  agent: Bot,
  model: Cpu,
  memory: Database,
  tool: Wrench,
  condition: GitBranch,
  output: FileText,
  external: Plug,
};
const KINDS: Record<NodeKind, string> = {
  trigger: 'Déclencheur',
  agent: 'Agent',
  model: 'Modèle',
  memory: 'Mémoire',
  tool: 'Outil',
  condition: 'Condition',
  output: 'Sortie',
  external: 'Service tiers',
};

export const kindLabel = (kind: NodeKind): string => KINDS[kind];
export const describeNode = (ref: string): string =>
  catalogEntry(ref)?.description ??
  "Nœud importé de n8n. Il dépend d'un service tiers et ne s'exécute pas ici.";
