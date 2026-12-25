import { type LabModule, MODULES } from '@kinetix/lab-registry';
import { Badge } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchModules } from '@/lib/api';

interface CatalogState {
  modules: readonly LabModule[];
  source: 'api' | 'local';
}

const LOCAL_CATALOG: CatalogState = { modules: MODULES, source: 'local' };

/** Catalogue public relu depuis l'API ; le registre local reste un repli utilisable hors ligne. */
export function Modules() {
  const [catalog, setCatalog] = useState<CatalogState>(LOCAL_CATALOG);

  useEffect(() => {
    let active = true;
    void fetchModules().then(
      ({ modules }) => {
        if (active) setCatalog({ modules, source: 'api' });
      },
      () => {
        if (active) setCatalog(LOCAL_CATALOG);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const ready = catalog.modules.filter((module) => module.status === 'ready');
  const soon = catalog.modules.filter((module) => module.status === 'soon');

  return (
    <section aria-labelledby="modules" className="border-line border-t bg-sunken/40">
      <div className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-accent-ink text-xs uppercase tracking-[0.16em]">
              Explorer le laboratoire
            </p>
            <h2 id="modules" className="mt-2 font-bold font-wide text-3xl">
              Disponible aujourd'hui
            </h2>
            <p className="mt-2 max-w-2xl text-ink-muted">
              Des outils reliés autour d'un même modèle mécanique.
            </p>
          </div>
          <Badge tone={catalog.source === 'api' ? 'ok' : 'neutral'}>
            {catalog.source === 'api' ? 'Catalogue API' : 'Catalogue local'}
          </Badge>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ready.map((module) => (
            <li key={module.path} className="min-w-0">
              <Link
                to={module.path}
                className="group flex h-full min-h-44 flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-accent hover:bg-elevated focus-visible:border-accent"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="font-mono text-accent-ink text-xs tnum">{module.milestone}</span>
                  <ArrowUpRight
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-ink-faint transition-colors group-hover:text-accent-ink"
                  />
                </span>
                <span className="mt-5 block font-semibold text-lg group-hover:text-accent-ink">
                  {module.title}
                </span>
                <span className="mt-2 block flex-1 text-ink-muted">{module.summary}</span>
                <span className="mt-5 flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink-faint">Ouvrir le module</span>
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="text-accent-ink transition-transform group-hover:translate-x-1"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-12 rounded-lg border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold font-wide text-2xl">En préparation</h2>
            <span className="text-ink-muted text-sm">Feuille de route du laboratoire</span>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {soon.map((module) => (
              <li key={module.path} className="min-w-0">
                <Link
                  to={module.path}
                  className="flex min-h-20 flex-col justify-center rounded-md border border-transparent px-3 py-3 hover:border-line hover:bg-elevated"
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-medium">{module.title}</span>
                    <Badge>bientôt</Badge>
                  </span>
                  <span className="mt-1 text-ink-muted text-xs">
                    {module.milestone} · {module.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
