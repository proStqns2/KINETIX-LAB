import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  type CadModel,
  type CadPart,
  CadPartSchema,
  createPart,
  DEFAULT_MODEL,
  type EditablePrimitiveKind,
  parseCadModel,
} from './model';

interface CadState {
  model: CadModel;
  selectedId: string | null;
  setModel: (model: CadModel) => void;
  select: (id: string | null) => void;
  updatePart: (id: string, patch: Partial<CadPart>) => void;
  addPart: (kind: EditablePrimitiveKind) => string;
  duplicatePart: (id: string) => string | null;
  removePart: (id: string) => void;
  reset: () => void;
}

const freshDefault = (): CadModel => parseCadModel(DEFAULT_MODEL);
const MAX_PARTS = 60;

function assertCapacity(parts: readonly CadPart[]): void {
  if (parts.length >= MAX_PARTS) throw new Error(`Un modèle est limité à ${MAX_PARTS} pièces.`);
}

/** Le même modèle alimente la CAO, l’IDE et le rechargement de la page. */
export const useCad = create<CadState>()(
  persist(
    (set, get) => ({
      model: freshDefault(),
      selectedId: freshDefault().parts[0]?.id ?? null,
      setModel: (model) => set({ model: parseCadModel(model), selectedId: null }),
      select: (selectedId) => set({ selectedId }),
      updatePart: (id, patch) =>
        set((state) => ({
          model: {
            ...state.model,
            parts: state.model.parts.map((item) =>
              item.id === id ? CadPartSchema.parse({ ...item, ...patch }) : item,
            ),
          },
        })),
      addPart: (kind) => {
        const item = createPart(kind, get().model.parts);
        assertCapacity(get().model.parts);
        set((state) => ({
          model: { ...state.model, parts: [...state.model.parts, item] },
          selectedId: item.id,
        }));
        return item.id;
      },
      duplicatePart: (id) => {
        const source = get().model.parts.find((item) => item.id === id);
        if (!source) return null;
        assertCapacity(get().model.parts);
        const copy =
          source.kind === 'mesh' || source.mesh
            ? // Un solide CSG ne peut pas être recréé à partir d’une primitive : on copie son maillage.
              { ...source, id: `piece-${get().model.parts.length + 1}-${Date.now().toString(36)}` }
            : createPart(source.kind, get().model.parts);
        const duplicate: CadPart = {
          ...copy,
          name: `${source.name} copie`.slice(0, 60),
          position: [source.position[0] + 0.6, source.position[1], source.position[2]],
          rotation: [...source.rotation],
          scale: [...source.scale],
          color: source.color,
        };
        set((state) => ({
          model: { ...state.model, parts: [...state.model.parts, duplicate] },
          selectedId: duplicate.id,
        }));
        return duplicate.id;
      },
      removePart: (id) =>
        set((state) => ({
          model: { ...state.model, parts: state.model.parts.filter((item) => item.id !== id) },
          selectedId: state.selectedId === id ? null : state.selectedId,
        })),
      reset: () => set({ model: freshDefault(), selectedId: freshDefault().parts[0]?.id ?? null }),
    }),
    {
      name: 'kinetix-cad-model',
      version: 1,
      partialize: (state) => ({ model: state.model }),
      merge: (persisted, current) => {
        const candidate = (persisted as { model?: unknown } | undefined)?.model;
        if (!candidate) return current;
        try {
          return { ...current, model: parseCadModel(candidate) };
        } catch {
          return current;
        }
      },
    },
  ),
);
