import type { LabModule, ModuleCategory } from './contracts';

export type { LabModule, ModuleCategory } from './contracts';

const ready = (
  path: string,
  title: string,
  summary: string,
  milestone = 'M0',
  category: ModuleCategory = 'outils',
): LabModule => ({
  path,
  title,
  summary,
  status: 'ready',
  milestone,
  category,
});
const soon = (
  path: string,
  title: string,
  milestone: string,
  summary: string,
  meanwhile: LabModule['meanwhile'],
  category: ModuleCategory = 'outils',
): LabModule => ({
  path,
  title,
  milestone,
  summary,
  status: 'soon',
  category,
  ...(meanwhile ? { meanwhile } : {}),
});

const SPARK = '/spark';
const CANVAS = '/system-design/modeling-agents';

/**
 * Source unique de la navigation, de la palette Ctrl+K et des pages « bientôt ».
 * L'ordre du catalogue suit le parcours projet demandé dans l'interface.
 */
export const MODULES: readonly LabModule[] = [
  ready(
    '/workbench',
    'Work & Build',
    'Un KinetixProject partagé : spécifier, modéliser, construire, asservir et valider.',
    'M0',
    'conception',
  ),
  ready('/agents', 'Agents IA', 'Cinq agents à interroger, évaluer et appeler par webhook.'),
  ready(
    '/simlab',
    'Simulations',
    'Console de mécanique et atelier Automatique / SLCI avec correcteurs et RK4.',
    'M3',
    'simulation',
  ),
  ready(
    '/elec-lab',
    'Circuit Lab',
    'Circuits RLC, filtres, Thévenin/Norton, résonance et bilans de puissance.',
    'M3',
    'simulation',
  ),
  ready(
    '/rdm-lab',
    'RDM Lab',
    'Poutres Euler-Bernoulli : moment fléchissant, flèche, contrainte et sécurité élastique.',
    'M3',
    'simulation',
  ),
  ready(
    '/thermal-lab',
    'Thermal Lab',
    'Conduction à travers une paroi multicouche : résistance, conductance, flux et températures.',
    'M3',
    'simulation',
  ),
  ready('/tp', 'TP & Rapports', 'TP01–TP04, mesures, erreurs relatives, QCM et rapports A4.', 'M2', 'outils'),
  ready('/settings', 'Réglages', 'Vos préférences, réunies sur une page.', 'M1'),
  ready(
    '/design',
    'Design & mouvement',
    'Boutons, cartes, chargements et animations du laboratoire, démontrés en direct.',
    'M1',
  ),
  ready(SPARK, 'SI-Spark', "D'une phrase au schéma cinématique, avec m et h calculés.", 'M0', 'calcul'),
  ready(
    CANVAS,
    'Modélisation par agents',
    "L'éditeur de workflows : câblez les agents, exécutez, inspectez.",
    'M0',
    'conception',
  ),
  ready('/status', 'État du service', 'Version déployée et état réel de l’IA serveur.'),
  ready(
    '/sysml',
    'SysML & UML',
    'Laboratoire de diagrammes, TP et traçabilité reliés au modèle cinématique.',
    'M2',
    'conception',
  ),
  ready(
    '/liaisons',
    'Liaisons',
    'Les liaisons normalisées ISO 3952, leurs torseurs et leurs conditions géométriques.',
    'M2',
    'calcul',
  ),
  soon(
    '/sysml-advanced',
    'SysML avancé',
    'M2',
    'Exigences, paramétrique et traçabilité.',
    undefined,
    'conception',
  ),
  ready('/cad-3d', 'CAO 3D', 'La modélisation 3D des solides du mécanisme.', 'M3', 'conception'),
  ready('/ide-3d', 'IDE 3D', 'Un modèle 3D piloté par du code.', 'M3', 'conception'),
  ready(
    '/Open-CAD.html',
    'Open CAD',
    'CAO JavaScript : écrivez des pièces 3D paramétriques en code et exportez en STL, OBJ ou 3MF.',
    'M3',
    'conception',
  ),
  soon(
    '/system-design',
    'Conception système',
    'M4',
    "La vue d'ensemble des architectures.",
    {
      text: "L'éditeur de workflows d'agents est disponible.",
      path: CANVAS,
    },
    'conception',
  ),
  soon(
    '/multi-work',
    'Multi-ateliers',
    'M4',
    'Plusieurs ateliers côte à côte sur le même modèle.',
    undefined,
  ),
  ready('/exports', 'Exports', 'Tous les exports réunis en un seul endroit.', 'M2', 'simulation'),
  ready(
    '/robotics-sim',
    'Robotics Simulation',
    'Rover à roues différentielles : BOM, pilotage en direct, simulation calculée et monteur série.',
    'M3',
    'simulation',
  ),
  ready(
    '/Electronics-Spark.html',
    'Electronics-Spark',
    'Robot Builder & Simulation : concevez des robots 3D, câblez l’électronique et programmez-les.',
    'M3',
    'conception',
  ),
  ready(
    '/learn-3d-modeling',
    'Learn 3D Modeling',
    'Modélisation 3D par primitives : scène calculée, visualisation et exports STL/OBJ/glTF.',
    'M3',
    'conception',
  ),
  ready(
    '/mechanical-agent',
    'Mechanical Simulation Agent',
    'Un agent IA analyse un mécanisme réel : mobilité et hyperstatisme calculés, simulation animée.',
    'M3',
    'calcul',
  ),
  ready(
    '/modeling',
    'Modeling',
    'Atelier de modélisation 3D : ajoutez, déplacez et exportez des pièces calculées.',
    'M3',
    'conception',
  ),
  ready(
    '/blender',
    'Blender Studio',
    'Atelier 3D complet style Blender : primitives, gizmos, booléens CSG, matériaux et exports en une page.',
    'M3',
    'conception',
  ),
];

export const READY = MODULES.filter((m) => m.status === 'ready');
export const SOON = MODULES.filter((m) => m.status === 'soon');
