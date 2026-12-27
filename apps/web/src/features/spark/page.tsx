import type { MechanismDef, Space } from '@kinetix/domain-kinematics';
import { Button, Segmented } from '@kinetix/ui';
import { DEFAULT_LAYERS, type LayerVisibility, type ProjectionKind } from '@kinetix/viz';
import { type ComponentType, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { SparkLogo } from '@/app/brand-mark';
import { useNavigate, useSearch } from '@/navigation';
import type { StageView } from '@/shared/mechanism/stage';
import { useModel } from '@/shared/mechanism/use-model';
import { useLab } from '@/store/lab';
import { Analysis } from './analysis';
import { SparkAssistant } from './assistant';
import { Dimensions } from './dimensions';
import {
  type JointOverrides,
  readJointOverrides,
  withJointOverrides,
  writeJointOverrides,
} from './editor-model';
import { markIntroSeen, shouldShowIntro } from './intro-state';
import { Isostatic } from './isostatic';
import { LayerControls } from './layer-controls';
import { Results } from './results';
import { Stages } from './stages';

type IntroComponent = ComponentType<{ open: boolean; onClose: () => void }>;

const VIEWS: readonly { value: StageView; label: string }[] = [
  { value: 'schema', label: 'Schéma' },
  { value: 'graphe', label: 'Graphe des liaisons' },
  { value: 'projection', label: 'Projections' },
];

const MechanismStage = lazy(() =>
  import('@/shared/mechanism/stage').then((module) => ({ default: module.MechanismStage })),
);
const IsoEditor = lazy(() => import('./iso-editor').then((module) => ({ default: module.IsoEditor })));
const ExportBar = lazy(() => import('./export-bar').then((module) => ({ default: module.ExportBar })));

const addressKey = (search: { m?: string; [key: string]: string | number | undefined }) => {
  const { m, space: _space, intro: _intro, ...params } = search;
  return JSON.stringify({ m, ...params });
};

/** L'adresse ouvre un modèle à l'arrivée, puis suit les modifications avec un léger retard. */
function useAddress(def: MechanismDef, introOpen: boolean) {
  const search = useSearch({ from: '/spark' });
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null);
  const navigate = useNavigate({ from: '/spark' });
  const open = useLab((s) => s.open);
  const model = useLab((s) => s.model);
  const opened = useRef<string | null>(null);
  // La sélection est immédiate pour l’export ; l’URL reste la source de vérité après navigation.
  useEffect(() => setSelectedSpace(search.space ?? null), [search.space]);
  const space = selectedSpace ?? search.space ?? def.space;
  const spaceRef = useRef(space);
  spaceRef.current = space;

  useEffect(() => {
    // Changer uniquement l'hypothèse ne doit pas rouvrir ni réinitialiser le modèle.
    const key = addressKey(search);
    if (!search.m || opened.current === key) return;
    opened.current = key;
    const { m, space: _space, intro: _intro, ...params } = search;
    open(m, params as Record<string, number>);
  }, [search, open]);

  useEffect(() => {
    // Ne pas remplacer l'URL pendant le chargement lazy de l'intro : la route
    // lazy peut sinon être démontée avant que le dialogue ait pu s'ouvrir.
    if (introOpen || search.intro === '1') return;
    const timer = setTimeout(() => {
      // Lire la référence au moment du timer évite d'écraser un choix fait pendant ce délai.
      const next: typeof search = 'spec' in model ? {} : { m: model.id, ...model.params };
      if (!('spec' in model) && def.space === 'plan' && spaceRef.current === 'spatial') {
        next.space = 'spatial';
      }
      opened.current = addressKey(next);
      void navigate({ search: next, replace: true, resetScroll: false });
    }, 250);
    return () => clearTimeout(timer);
  }, [model, navigate, def, introOpen, search.intro]);

  const setSpace = (nextSpace: Space) => {
    setSelectedSpace(nextSpace);
    spaceRef.current = nextSpace;
    const next = { ...search };
    if (nextSpace === def.space) delete next.space;
    else next.space = nextSpace;
    void navigate({ search: next, replace: true, resetScroll: false });
  };

  const setIntroRequested = (open: boolean) => {
    const next = { ...search };
    if (open) next.intro = '1';
    else delete next.intro;
    void navigate({ search: next, replace: true, resetScroll: false });
  };

  return { space, setSpace, setIntroRequested };
}

export default function SparkPage() {
  const { def, params } = useModel();
  const open = useLab((state) => state.open);
  const notify = useLab((state) => state.notify);
  const [overrides, setOverrides] = useState<JointOverrides>(() => readJointOverrides(def.id));
  const editedDef = useMemo(() => withJointOverrides(def, overrides), [def, overrides]);
  useEffect(() => setOverrides(readJointOverrides(def.id)), [def.id]);
  const updateOverrides = (next: JointOverrides) => {
    setOverrides(next);
    try {
      writeJointOverrides(def.id, next);
    } catch (error) {
      notify(
        `Édition ISO non persistée : ${error instanceof Error ? error.message : String(error)}`,
        'danger',
      );
    }
  };
  const [introOpen, setIntroOpen] = useState(shouldShowIntro);
  const { space, setSpace, setIntroRequested } = useAddress(def, introOpen);
  const [IntroComponent, setIntroComponent] = useState<IntroComponent | null>(null);
  useEffect(() => {
    if (!introOpen) return;
    let active = true;
    void import('./intro')
      .then((module) => {
        if (active) setIntroComponent(() => module.default);
      })
      .catch((error) => {
        if (active)
          notify(
            `Introduction indisponible : ${error instanceof Error ? error.message : String(error)}`,
            'danger',
          );
      });
    return () => {
      active = false;
    };
  }, [introOpen, notify]);
  const [view, setView] = useState<StageView>('schema');
  const [projection, setProjection] = useState<ProjectionKind>('face');
  const [layers, setLayers] = useState<LayerVisibility>({ ...DEFAULT_LAYERS });
  const closeIntro = () => {
    markIntroSeen();
    setIntroOpen(false);
    setIntroRequested(false);
  };
  const openIntro = () => {
    setIntroOpen(true);
    setIntroRequested(true);
  };
  const svg = useRef<SVGSVGElement>(null);

  return (
    <>
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[21rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)_22rem]">
        <section
          aria-label="Énoncé"
          className="flex flex-col gap-4 p-4 sm:p-5 lg:row-span-2 lg:border-line lg:border-r xl:row-span-1"
        >
          <div className="flex items-center gap-3">
            <SparkLogo />
            <h1 className="font-bold font-wide text-2xl">SI-Spark</h1>
          </div>
          <SparkAssistant />
          <Suspense
            fallback={
              <p role="status" className="text-ink-muted text-sm">
                Chargement de l’éditeur ISO…
              </p>
            }
          >
            <IsoEditor
              def={editedDef}
              params={params}
              overrides={overrides}
              onOverrides={updateOverrides}
              onOpenMechanism={(id) => {
                setOverrides({});
                if (!open(id)) notify(`Mécanisme inconnu : ${id}.`, 'danger');
              }}
              onNotice={notify}
            />
          </Suspense>
          <div className="max-lg:hidden">
            <Dimensions def={editedDef} params={params} />
          </div>
        </section>

        <section aria-label="Schéma" className="flex min-w-0 flex-col border-line border-t lg:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-line border-b px-4 py-2.5">
            <h2 className="font-semibold text-lg">{def.name}</h2>
            <Segmented<StageView> label="Vue" value={view} options={VIEWS} onChange={setView} />
            {view === 'projection' && (
              <label className="text-ink-muted text-sm" htmlFor="spark-projection">
                Projection
                <select
                  id="spark-projection"
                  value={projection}
                  className="ml-2 h-9 rounded-md border border-line-strong bg-sunken px-2 text-ink"
                  onChange={(event) => setProjection(event.currentTarget.value as ProjectionKind)}
                >
                  <option value="face">Face</option>
                  <option value="dessus">Dessus</option>
                  <option value="droite">Droite</option>
                  <option value="iso">Iso 3D</option>
                </select>
              </label>
            )}
            <LayerControls value={layers} onChange={setLayers} />
          </div>
          <Suspense
            fallback={
              <p role="status" className="p-4 text-ink-muted text-sm">
                Chargement du schéma…
              </p>
            }
          >
            <MechanismStage
              key={def.id}
              def={editedDef}
              params={params}
              view={view}
              projection={projection}
              layers={layers}
              analysisSpace={space}
              svgRef={svg}
              className="h-[20rem] sm:h-[28rem] xl:h-[calc(100dvh-21rem)] xl:min-h-[26rem]"
            >
              {(q) => (
                <Suspense fallback={null}>
                  <ExportBar def={editedDef} params={params} q={q} svg={svg} space={space} />
                </Suspense>
              )}
            </MechanismStage>
          </Suspense>
        </section>

        <section
          aria-label="Résultats"
          className="divide-y divide-line border-line border-t xl:border-t-0 xl:border-l"
        >
          <Results def={editedDef} params={params} space={space} onSpace={setSpace} />
          <div className="p-4 lg:hidden">
            <Dimensions def={editedDef} params={params} />
          </div>
          <Isostatic def={editedDef} params={params} />
          <Analysis def={editedDef} params={params} space={space} />
          <Stages />
        </section>
      </div>
      {introOpen && IntroComponent && <IntroComponent open={introOpen} onClose={closeIntro} />}
      {!introOpen && (
        <div className="flex justify-end border-line border-t bg-sunken px-4 py-2">
          <Button variant="ghost" size="sm" onClick={openIntro}>
            Revoir l’intro
          </Button>
        </div>
      )}
    </>
  );
}
