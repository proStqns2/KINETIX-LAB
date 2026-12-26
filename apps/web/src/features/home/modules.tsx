import { type LabModule, MODULES, type ModuleCategory } from '@kinetix/lab-registry';
import { MODULE_CATEGORIES } from '@kinetix/lab-registry/categories';
import { Badge } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchModules } from '@/lib/api';

interface CatalogState {
  modules: readonly LabModule[];
  source: 'api' | 'local';
}

type CategoryFilter = 'tous' | ModuleCategory;
const LOCAL_CATALOG: CatalogState = { modules: MODULES, source: 'local' };

/** Catalogue public relu depuis l'API ; le registre local reste un repli utilisable hors ligne. */
export function Modules() {
  const [catalog, setCatalog] = useState<CatalogState>(LOCAL_CATALOG);
  const [category, setCategory] = useState<CategoryFilter>('tous');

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

  const visible = catalog.modules.filter((module) => category === 'tous' || module.category === category);
  const ready = visible.filter((module) => module.status === 'ready');
  const soon = visible.filter((module) => module.status === 'soon');
  const groups = MODULE_CATEGORIES.map((group) => ({
    ...group,
    modules: ready.filter((module) => module.category === group.id),
  })).filter((group) => group.modules.length > 0);

  return (
    <section id="modules-catalog" aria-labelledby="modules" className="home-section bg-sunken/30">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-kicker">03 · Les ateliers</p>
            <h2 id="modules" className="home-section-title">
              Disponible aujourd'hui
            </h2>
            <p className="home-section-description">
              Choisissez par usage : chaque atelier conserve son propre espace de travail.
            </p>
          </div>
          <Badge tone={catalog.source === 'api' ? 'ok' : 'neutral'}>
            {catalog.source === 'api' ? 'Catalogue API' : 'Catalogue local'}
          </Badge>
        </div>

        <div className="home-filters">
          <button
            type="button"
            className="home-filter"
            aria-pressed={category === 'tous'}
            onClick={() => setCategory('tous')}
          >
            Tous les modules
            <span className="home-filter-count">
              {catalog.modules.filter((m) => m.status === 'ready').length}
            </span>
          </button>
          {MODULE_CATEGORIES.map((group) => (
            <button
              key={group.id}
              type="button"
              className="home-filter"
              aria-pressed={category === group.id}
              onClick={() => setCategory(group.id)}
            >
              {group.label}
              <span className="home-filter-count">
                {
                  catalog.modules.filter(
                    (module) => module.status === 'ready' && module.category === group.id,
                  ).length
                }
              </span>
            </button>
          ))}
        </div>

        <div>
          {groups.map((group) => (
            <section key={group.id} className="home-module-group" aria-labelledby={`groupe-${group.id}`}>
              <h3 id={`groupe-${group.id}`} className="home-module-group-title">
                {group.label}
              </h3>
              <ul className="home-module-grid">
                {group.modules.map((module) => (
                  <li key={module.path} className="min-w-0">
                    <Link to={module.path} className="home-module-card">
                      <span className="home-module-card-top">
                        <span className="home-module-milestone">{module.milestone}</span>
                        <ArrowUpRight size={18} aria-hidden="true" className="text-ink-faint" />
                      </span>
                      <h3>{module.title}</h3>
                      <p>{module.summary}</p>
                      <span className="home-module-card-footer">
                        <span>Ouvrir le module</span>
                        <ArrowRight size={16} aria-hidden="true" className="text-accent-ink" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {soon.length > 0 && (
          <details className="home-soon">
            <summary>
              En préparation <span className="text-ink-muted font-normal">· {soon.length} jalons</span>
            </summary>
            <div className="home-soon-grid">
              {soon.map((module) => (
                <div key={module.path} className="home-soon-item">
                  <Link to={module.path}>{module.title}</Link>
                  <p>
                    {module.milestone} · {module.summary}
                  </p>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
