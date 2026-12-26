import { LabProject as LabProjectSchema } from '@kinetix/modeling-core';
import { parseCadModel } from '@/shared/cad/model';
import { useCad } from '@/shared/cad/store';
import { normalizeProjectMechanism, SCIENCE_PRECISIONS } from '@/shared/project/model';
import { useLab } from './lab';
import { useModeling } from './modeling';
import { useProject } from './project';

let started = false;
let applyingProject = false;
const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

/**
 * Les anciens magasins restent des adaptateurs pour les composants existants.
 * KinetixProject est la source de vérité ; les comparaisons évitent les boucles de synchronisation.
 */
export function synchronizeProjectStores(): void {
  if (started) return;
  started = true;

  const hasSavedProject =
    typeof localStorage !== 'undefined' && localStorage.getItem('kinetix-project') !== null;
  if (!hasSavedProject) {
    const lab = useLab.getState();
    const current = useProject.getState().project;
    useProject.getState().setProject({
      ...current,
      precision: SCIENCE_PRECISIONS.includes(lab.precision as (typeof SCIENCE_PRECISIONS)[number])
        ? (lab.precision as (typeof SCIENCE_PRECISIONS)[number])
        : current.precision,
      mode: lab.scienceMode,
      models: {
        ...current.models,
        mechanism: normalizeProjectMechanism(lab.model),
        sysml: useModeling.getState().project,
        cad: parseCadModel(useCad.getState().model),
      },
    });
  }

  const syncFromProject = (): void => {
    applyingProject = true;
    try {
      const project = useProject.getState().project;
      const lab = useLab.getState();
      if (!same(project.models.mechanism, lab.model)) useLab.setState({ model: project.models.mechanism });
      if (project.precision !== lab.precision || project.mode !== lab.scienceMode) {
        useLab.setState({ precision: project.precision, scienceMode: project.mode });
      }
      const cad = useCad.getState();
      if (!same(project.models.cad, cad.model)) cad.setModel(project.models.cad);
      const modeling = useModeling.getState();
      if (!same(project.models.sysml, modeling.project)) modeling.setProject(project.models.sysml);
    } finally {
      applyingProject = false;
    }
  };

  useProject.subscribe(syncFromProject);
  // Une persistance existante ne doit pas laisser les adaptateurs sur une ancienne version.
  syncFromProject();

  useLab.subscribe((state, previous) => {
    if (applyingProject) return;
    if (!same(state.model, previous.model)) {
      try {
        useProject.getState().setMechanism(normalizeProjectMechanism(state.model));
      } catch (cause) {
        console.error('Modèle SI-Spark incompatible avec KinetixProject.', cause);
      }
    }
    if (state.scienceMode !== previous.scienceMode || state.precision !== previous.precision) {
      if (SCIENCE_PRECISIONS.includes(state.precision as (typeof SCIENCE_PRECISIONS)[number])) {
        useProject.getState().setPrecision(state.precision as (typeof SCIENCE_PRECISIONS)[number]);
        useProject.getState().setMode(state.scienceMode);
      } else {
        useLab.setState({ precision: 3 });
      }
    }
  });

  useCad.subscribe((state, previous) => {
    if (same(state.model, previous.model)) return;
    try {
      useProject.getState().setCad(parseCadModel(state.model));
    } catch (cause) {
      console.error('Modèle CAO incompatible avec KinetixProject.', cause);
    }
  });

  useModeling.subscribe((state, previous) => {
    if (same(state.project, previous.project)) return;
    const parsed = LabProjectSchema.safeParse(state.project);
    if (!parsed.success) {
      console.error('Modèle SysML incompatible avec KinetixProject.', parsed.error.issues);
      return;
    }
    useProject.getState().setSysml(parsed.data);
  });
}
