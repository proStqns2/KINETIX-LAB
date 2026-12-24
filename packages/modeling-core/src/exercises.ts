import { LAB_EXERCISE_IDS } from './exercise-ids';
import type { LabExercise, LabProject } from './schema';

export const LAB_EXERCISES: readonly LabExercise[] = [
  {
    id: LAB_EXERCISE_IDS[0],
    title: 'TP 01 · Exigences et bloc fonctionnel',
    statement:
      'Modéliser une exigence de bielle-manivelle et la relier au bloc fonctionnel par une relation satisfy.',
    systemData: 'Une exigence doit être textuelle et reliée à au moins un bloc ou une interface bloc.',
    objectives: [
      {
        id: 'ob-01-1',
        label: 'Exigence reliée au modèle',
        ruleId: 'requirement-linked',
        expectation: 'absent',
      },
      {
        id: 'ob-01-2',
        label: 'Relation d’exigence cohérente',
        ruleId: 'requirement-relation',
        expectation: 'absent',
      },
    ],
    hints: [
      'Créez un nœud requirement avec un texte.',
      'Créez un bloc, puis une arête satisfy entre les deux.',
    ],
  },
  {
    id: LAB_EXERCISE_IDS[1],
    title: 'TP 02 · Interfaces et flux d’énergie',
    statement:
      'Décrire une interface bloc avec un port et un flux énergie, puis la relier au bloc manivelle par allocation.',
    systemData: 'Une interface block doit avoir au moins un attribut et déclarer le flux de son port.',
    objectives: [
      {
        id: 'ob-02-1',
        label: 'Interface typée par ses attributs',
        ruleId: 'interface-typed',
        expectation: 'absent',
      },
      { id: 'ob-02-2', label: 'Flux d’interface déclaré', ruleId: 'flow-declared', expectation: 'absent' },
      {
        id: 'ob-02-3',
        label: 'Interface allouée au bloc',
        ruleId: 'allocation-linked',
        expectation: 'absent',
      },
      {
        id: 'ob-02-4',
        label: 'Exigence reliée au modèle',
        ruleId: 'requirement-linked',
        expectation: 'absent',
      },
    ],
    hints: [
      'Ajoutez un attribut à l’interface bloc.',
      'Renseignez le port avec le flux énergie.',
      'Reliez l’exigence au bloc par satisfy.',
    ],
  },
  {
    id: LAB_EXERCISE_IDS[2],
    title: 'TP 03 · Séquence et machine à états UML',
    statement:
      'Modéliser deux lignes de vie reliées par un message, puis deux états UML reliés par une transition événementielle.',
    systemData:
      'Un message relie deux lignes de vie ; une transition relie deux états et possède un événement.',
    objectives: [
      {
        id: 'ob-03-1',
        label: 'Messages entre lignes de vie',
        ruleId: 'messages-on-lifelines',
        expectation: 'absent',
      },
      {
        id: 'ob-03-2',
        label: 'Transitions avec événement',
        ruleId: 'transition-event',
        expectation: 'absent',
      },
      {
        id: 'ob-03-3',
        label: 'Relations de cas d’utilisation',
        ruleId: 'usecase-relations',
        expectation: 'absent',
      },
    ],
    hints: [
      'Placez les messages entre deux nœuds lifeline.',
      'Ajoutez un événement à la transition.',
      'N’utilisez include ou extend qu’entre deux useCase.',
    ],
  },
] as const;

export const findExercise = (id: string): LabExercise | undefined =>
  LAB_EXERCISES.find((exercise) => exercise.id === id);

export function emptyProject(): LabProject {
  return {
    projectMeta: {
      id: 'projet-kinetix',
      title: 'Bielle-manivelle · laboratoire SysML/UML',
      mechanismId: 'bielle-manivelle',
      exerciseId: LAB_EXERCISE_IDS[0],
      params: { r: 46, l: 180, e: 0 },
      domain: 'mécatronique',
      level: 'lycée-SI',
      mode: 'sysml',
      analysisMode: 'plan',
    },
    nodes: [],
    edges: [],
  };
}

export function projectForExercise(exercise: LabExercise): LabProject {
  const project = emptyProject();
  project.projectMeta.exerciseId = exercise.id;
  project.projectMeta.mode = exercise.id === LAB_EXERCISE_IDS[2] ? 'uml' : 'sysml';
  return project;
}
