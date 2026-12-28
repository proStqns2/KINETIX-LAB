import type { Workflow } from '@kinetix/agents-core';
import {
  defaultParams,
  findMechanism,
  type MechanismDef,
  type Params,
  sanitizeParams,
} from '@kinetix/domain-kinematics';
import type { MechanismSpec, SparkImage, SparkResponse, StageReport } from '@kinetix/spark-core';
import { plural } from '@kinetix/spark-core/format';
import { definitionFromSpec } from '@kinetix/spark-core/spec-model';
import type { ThemeId } from '@kinetix/tokens';
import { temporal } from 'zundo';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PREFERENCES, type MotionPreference } from '@/shared/preferences';

export type ModelRef = { id: string; params: Params } | { spec: MechanismSpec; provenance: string };

export type Outcome =
  | { kind: 'local'; input: string; stages: StageReport[]; ok: boolean; reason: string | null }
  | { kind: 'ai-pending'; input: string; reason: string; mode: 'text' | 'image' }
  | { kind: 'ai'; input: string; reason: string; response: SparkResponse; mode: 'text' | 'image' };

export interface Notice {
  id: number;
  text: string;
  tone: 'ok' | 'danger';
}

interface LabState {
  theme: ThemeId;
  motion: MotionPreference;
  grid: boolean;
  scienceMode: 'etudiant' | 'ingenieur';
  precision: number;
  model: ModelRef;
  outcome: Outcome | null;
  workflow: Workflow | null;
  notice: Notice | null;
  setTheme: (theme: ThemeId) => void;
  setMotion: (motion: MotionPreference) => void;
  setGrid: (grid: boolean) => void;
  setScienceMode: (mode: 'etudiant' | 'ingenieur') => void;
  setPrecision: (precision: number) => void;
  resetPreferences: () => void;
  /** Moteur local d'abord pour le texte ; une image passe par le fournisseur serveur puis est recalculée. */
  submit: (input: string, options?: { allowAi?: boolean; image?: SparkImage }) => Promise<void>;
  open: (id: string, params?: Params) => boolean;
  setParam: (id: string, value: number) => void;
  setWorkflow: (workflow: Workflow) => void;
  notify: (text: string, tone?: Notice['tone']) => void;
  dismiss: () => void;
}

const FIRST = 'bielle-manivelle';
const PRECISIONS: readonly number[] = [2, 3, 4, 6];
const libraryModel = (id: string, params?: Params): ModelRef | null => {
  const def = findMechanism(id);
  return def ? { id, params: sanitizeParams(def, params ?? defaultParams(def)) } : null;
};
const firstModel = libraryModel(FIRST) as ModelRef;

/** Définition et paramètres du modèle courant. Un modèle d'IA n'a pas de paramètres. */
export function resolveModel(model: ModelRef): { def: MechanismDef; params: Params } {
  if ('spec' in model) return { def: definitionFromSpec(model.spec), params: {} };
  const def = findMechanism(model.id) ?? (findMechanism(FIRST) as MechanismDef);
  return { def, params: sanitizeParams(def, model.params) };
}

let noticeId = 0;

/**
 * Préférences et résultats locaux. Le document KinetixProject est synchronisé par
 * `store/sync`, qui est chargé à la demande pour ne pas alourdir la coque.
 */
export const useLab = create<LabState>()(
  temporal(
    persist(
      (set, get) => ({
        theme: 'studio',
        motion: DEFAULT_PREFERENCES.motion,
        grid: DEFAULT_PREFERENCES.grid,
        scienceMode: 'etudiant',
        precision: 3,
        model: firstModel,
        outcome: null,
        workflow: null,
        notice: null,
        setTheme: (theme) => {
          if (typeof document !== 'undefined') {
            const root = document.documentElement;
            // Bascule atomique : on force `transition: none` le temps d'un
            // repaint (double rAF) pour éviter l'orage de repaint grisâtre
            // intermédiaire, puis on retire la classe. La bascule est nette
            // et synchronisée, sans désynchronisation.
            root.classList.add('theme-switching');
            root.dataset.theme = theme;
            requestAnimationFrame(() =>
              requestAnimationFrame(() => root.classList.remove('theme-switching')),
            );
          }
          set({ theme });
        },
        setMotion: (motion) => set({ motion }),
        setGrid: (grid) => set({ grid }),
        setScienceMode: (scienceMode) => set({ scienceMode }),
        setPrecision: (precision) => {
          if (PRECISIONS.includes(precision)) set({ precision });
        },
        resetPreferences: () => {
          if (typeof document !== 'undefined') document.documentElement.dataset.theme = 'studio';
          set({ theme: 'studio', ...DEFAULT_PREFERENCES, scienceMode: 'etudiant', precision: 3 });
        },
        submit: async (input, { allowAi = true, image } = {}) => {
          const requestAi = async (reason: string, mode: 'text' | 'image') => {
            const pending: Outcome = { kind: 'ai-pending', input, reason, mode };
            set({ outcome: pending });
            const { askSpark } = await import('@/lib/api');
            const response = await askSpark(input, mode === 'image' ? image : undefined);
            // Une demande plus récente a pris la main : sa réponse prime.
            if (get().outcome !== pending) return;
            set({ outcome: { kind: 'ai', input, reason, response, mode } });
            if (response.ok) {
              const provenance = `${response.model}, ${plural(response.attempts, 'essai')}, ${response.latencyMs} ms`;
              set({ model: { spec: response.spec, provenance } });
            }
          };

          if (image && allowAi) {
            await requestAi('Analyse de l’image fournie', 'image');
            return;
          }

          const { model } = get();
          const { runLocal } = await import('@kinetix/spark-core/pipeline');
          const run = runLocal(input, 'spec' in model ? undefined : resolveModel(model));
          const reason =
            run.interpretation.kind === 'unknown'
              ? run.interpretation.reason
              : (run.stages.find((s) => s.status === 'failed')?.detail ?? null);
          set({ outcome: { kind: 'local', input, stages: run.stages, ok: run.model !== null, reason } });
          if (run.model) {
            set({ model: { id: run.model.def.id, params: run.model.params } });
            return;
          }
          if (run.interpretation.kind !== 'unknown' || !allowAi || input.trim().length < 3) return;

          await requestAi(run.interpretation.reason, 'text');
        },
        open: (id, params) => {
          const model = libraryModel(id, params);
          if (model) set({ model, outcome: null });
          return model !== null;
        },
        setParam: (id, value) =>
          set(({ model }) =>
            'spec' in model ? {} : { model: { ...model, params: { ...model.params, [id]: value } } },
          ),
        setWorkflow: (workflow) => set({ workflow }),
        notify: (text, tone = 'ok') => {
          noticeId += 1;
          set({ notice: { id: noticeId, text, tone } });
        },
        dismiss: () => set({ notice: null }),
      }),
      {
        name: 'kinetix-lab',
        version: 1,
        // Les modèles restent dans KinetixProject ; seules les préférences locales sont persistées ici.
        partialize: ({ theme, motion, grid, scienceMode, precision, workflow }) => ({
          theme,
          motion,
          grid,
          scienceMode,
          precision,
          workflow,
        }),
      },
    ),
    {
      limit: 80,
      partialize: ({ workflow }) => ({ workflow }),
      equality: (a, b) => a.workflow === b.workflow,
    },
  ),
);
