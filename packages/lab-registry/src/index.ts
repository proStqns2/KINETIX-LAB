export interface LabModule {
  /** Une seule URL par module. */
  path: string;
  title: string;
  summary: string;
  status: 'ready' | 'soon';
  milestone: string;
  /** Pour un module à venir : ce que l'on peut déjà faire aujourd'hui. */
  meanwhile?: { text: string; path: string };
}

const ready = (path: string, title: string, summary: string, milestone = 'M0'): LabModule => ({
  path,
  title,
  summary,
  status: 'ready',
  milestone,
});
const soon = (
  path: string,
  title: string,
  milestone: string,
  summary: string,
  meanwhile: LabModule['meanwhile'],
): LabModule => ({ path, title, milestone, summary, status: 'soon', ...(meanwhile ? { meanwhile } : {}) });

const SPARK = '/spark';
const CANVAS = '/system-design/modeling-agents';

/** Source unique de la navigation, de la palette Ctrl+K et des pages « bientôt ». */
export const MODULES: readonly LabModule[] = [
  ready(SPARK, 'SI-Spark', "D'une phrase au schéma cinématique, avec m et h calculés."),
  ready('/agents', 'Agents', 'Cinq agents à interroger, évaluer et appeler par webhook.'),
  ready(
    CANVAS,
    'Modélisation par agents',
    "L'éditeur de workflows : câblez les agents, exécutez, inspectez.",
  ),
  ready('/status', 'État du service', "Version déployée et état réel de l'IA serveur."),
  ready(
    '/sysml',
    'SysML & UML',
    'Laboratoire de diagrammes, TP et traçabilité reliés au modèle cinématique.',
    'M2',
  ),
  soon('/cinematique', 'Cinématique', 'M2', "L'étude d'un mécanisme en sept étapes, du modèle au bilan.", {
    text: 'SI-Spark calcule déjà la mobilité et l’hyperstatisme de dix mécanismes.',
    path: SPARK,
  }),
  soon(
    '/liaisons',
    'Liaisons',
    'M2',
    'Les liaisons normalisées ISO 3952, leurs torseurs et leurs conditions géométriques.',
    {
      text: 'Le graphe des liaisons de chaque mécanisme se lit dans SI-Spark.',
      path: SPARK,
    },
  ),
  soon('/sysml-advanced', 'SysML avancé', 'M2', 'Exigences, paramétrique et traçabilité.', undefined),
  soon('/cad-3d', 'CAO 3D', 'M3', 'La modélisation 3D des solides du mécanisme.', undefined),
  soon('/ide-3d', 'IDE 3D', 'M3', 'Un modèle 3D piloté par du code.', undefined),
  soon('/simlab', 'SimLab', 'M3', 'La simulation du mouvement et le tracé des grandeurs.', {
    text: 'SI-Spark anime déjà le mécanisme et affiche ses grandeurs à chaque position.',
    path: SPARK,
  }),
  soon('/system-design', 'Conception système', 'M4', "La vue d'ensemble des architectures.", {
    text: "L'éditeur de workflows d'agents est disponible.",
    path: CANVAS,
  }),
  soon(
    '/multi-work',
    'Multi-ateliers',
    'M4',
    'Plusieurs ateliers côte à côte sur le même modèle.',
    undefined,
  ),
  soon('/exports', 'Exports', 'M2', 'Tous les exports réunis en un seul endroit.', {
    text: 'SI-Spark exporte déjà en SVG, PNG et TikZ.',
    path: SPARK,
  }),
  soon('/settings', 'Réglages', 'M1', 'Vos préférences, réunies sur une page.', {
    text: 'Le thème se change avec le bouton en haut de page.',
    path: SPARK,
  }),
];

export const READY = MODULES.filter((m) => m.status === 'ready');
export const SOON = MODULES.filter((m) => m.status === 'soon');
