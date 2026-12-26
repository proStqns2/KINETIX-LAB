import type { ModuleCategory } from './contracts';

export const MODULE_CATEGORIES = [
  { id: 'calcul', label: 'Calcul & analyse', description: 'Modéliser, vérifier et exporter.' },
  { id: 'conception', label: 'Conception & modélisation', description: 'CAO, SysML et workflows.' },
  { id: 'simulation', label: 'Simulation & exports', description: 'Animer, simuler et partager.' },
  { id: 'outils', label: 'Agents & outils', description: 'Automatiser et configurer.' },
] as const satisfies readonly { id: ModuleCategory; label: string; description: string }[];
