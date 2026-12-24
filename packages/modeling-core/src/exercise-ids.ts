/** Identifiants légers pour valider une URL sans charger les énoncés complets des TP. */
export const LAB_EXERCISE_IDS = ['tp-01-exigences', 'tp-02-interfaces', 'tp-03-uml'] as const;

export function isLabExerciseId(id: string): boolean {
  return (LAB_EXERCISE_IDS as readonly string[]).includes(id);
}
