import type { MechanismDef, Space } from '@kinetix/domain-kinematics';
import { Button, Segmented } from '@kinetix/ui';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { PromptForm } from '@/shared/mechanism/prompt';
import { MechanismStage, type StageView } from '@/shared/mechanism/stage';
import { useModel } from '@/shared/mechanism/use-model';
import { Verdict } from '@/shared/mechanism/verdict';
import { useLab } from '@/store/lab';
import { Analysis } from './analysis';
import { Dimensions } from './dimensions';
import { ExportBar } from './export-bar';
import { markIntroSeen, shouldShowIntro } from './intro-state';
import { Isostatic } from './isostatic';
import { Results } from './results';
import { Stages } from './stages';

const VIEWS = [
  { value: 'schema', label: 'Schéma' },
  { value: 'graphe', label: 'Graphe des liaisons' },
] as const;

const SparkIntro = lazy(() => import('./intro'));

const addressKey = (search: { m?: string; [key: string]: string | number | undefined }) => {
  const { m, space: _space, ...params } = search;
  return JSON.stringify({ m, ...params });
};

/** L'adresse ouvre un modèle à l'arrivée, puis suit les modifications avec un léger retard. */
function useAddress(def: MechanismDef) {
  const search = useSearch({ from: '/spark' });
  const navigate = useNavigate({ from: '/spark' });
  const open = useLab((s) => s.open);
  const model = useLab((s) => s.model);
  const opened = useRef<string | null>(null);
  const space = search.space ?? def.space;
  const spaceRef = useRef(space);
  spaceRef.current = space;

  useEffect(() => {
    // Changer uniquement l'hypothèse ne doit pas rouvrir ni réinitialiser le modèle.
    const key = addressKey(search);
    if (!search.m || opened.current === key) return;
    opened.current = key;
    const { m, space: _space, ...params } = search;
    open(m, params as Record<string, number>);
  }, [search, open]);

  useEffect(() => {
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
  }, [model, navigate, def]);

  const setSpace = (nextSpace: Space) => {
    spaceRef.current = nextSpace;
    const next = { ...search };
    if (nextSpace === def.space) delete next.space;
    else next.space = nextSpace;
    void navigate({ search: next, replace: true, resetScroll: false });
  };

  return { space, setSpace };
}

export default function SparkPage() {
  const { def, params } = useModel();
  const { space, setSpace } = useAddress(def);
  const [view, setView] = useState<StageView>('schema');
  const [introOpen, setIntroOpen] = useState(shouldShowIntro);
  const closeIntro = () => {
    markIntroSeen();
    setIntroOpen(false);
  };
  const svg = useRef<SVGSVGElement>(null);

  return (
    <>
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[21rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)_22rem]">
        <section
          aria-label="Énoncé"
          className="flex flex-col gap-4 p-4 sm:p-5 lg:row-span-2 lg:border-line lg:border-r xl:row-span-1"
        >
          <h1 className="font-bold font-wide text-2xl">SI-Spark</h1>
          <PromptForm label="Décrivez un mécanisme, ou modifiez celui affiché" />
          <Verdict />
          <div className="max-lg:hidden">
            <Dimensions def={def} params={params} />
          </div>
        </section>

        <section aria-label="Schéma" className="flex min-w-0 flex-col border-line border-t lg:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-line border-b px-4 py-2.5">
            <h2 className="font-semibold text-lg">{def.name}</h2>
            <Segmented label="Vue" value={view} options={VIEWS} onChange={setView} />
          </div>
          <MechanismStage
            key={def.id}
            def={def}
            params={params}
            view={view}
            svgRef={svg}
            className="h-[20rem] sm:h-[28rem] xl:h-[calc(100dvh-21rem)] xl:min-h-[26rem]"
          >
            {(q) => <ExportBar def={def} params={params} q={q} svg={svg} space={space} />}
          </MechanismStage>
        </section>

        <section
          aria-label="Résultats"
          className="divide-y divide-line border-line border-t xl:border-t-0 xl:border-l"
        >
          <Results def={def} params={params} space={space} onSpace={setSpace} />
          <div className="p-4 lg:hidden">
            <Dimensions def={def} params={params} />
          </div>
          <Isostatic def={def} params={params} />
          <Analysis def={def} params={params} space={space} />
          <Stages />
        </section>
      </div>
      {introOpen && (
        <Suspense fallback={null}>
          <SparkIntro open={introOpen} onClose={closeIntro} />
        </Suspense>
      )}
      {!introOpen && (
        <div className="flex justify-end border-line border-t bg-sunken px-4 py-2">
          <Button variant="ghost" size="sm" onClick={() => setIntroOpen(true)}>
            Revoir l’intro
          </Button>
        </div>
      )}
    </>
  );
}
