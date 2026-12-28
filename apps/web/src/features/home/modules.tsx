import { type LabModule, MODULES, type ModuleCategory } from '@kinetix/lab-registry';
import { MODULE_CATEGORIES } from '@kinetix/lab-registry/categories';
import { Badge } from '@kinetix/ui';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchModules } from '@/lib/api';
import { Link } from '@/navigation';

interface CatalogState {
  modules: readonly LabModule[];
  source: 'api' | 'local';
}

type CategoryFilter = 'tous' | ModuleCategory;
const LOCAL_CATALOG: CatalogState = { modules: MODULES, source: 'local' };

const DISCIPLINES = [
  {
    id: 'projet',
    title: 'Parcours projet & IA',
    description: 'Du projet partagé aux agents, aux simulations puis aux rapports.',
    paths: ['/workbench', '/agents', '/simlab', '/tp', '/settings'],
    openPath: '/workbench',
    level: 'IA',
    tpPath: '/tp',
  },
  {
    id: 'mecanique',
    title: 'Mécanique',
    description: 'ISO 3952, torseurs, mobilité et cinématique.',
    paths: ['/spark', '/liaisons'],
    openPath: '/spark',
    level: 'Sup',
    tpPath: '/tp?tp=tp01',
  },
  {
    id: 'automatique',
    title: 'Automatique / SLCI',
    description: 'Systèmes asservis, correcteurs P/PI/PD/PID et RK4.',
    paths: ['/simlab'],
    openPath: '/simlab?vue=automatique',
    level: 'Spé',
    tpPath: '/tp?tp=tp02',
  },
  {
    id: 'electricite',
    title: 'Génie Électrique',
    description: 'RLC, filtres, Thévenin/Norton et bilans de puissance.',
    paths: ['/elec-lab'],
    openPath: '/elec-lab',
    level: 'Spé',
    tpPath: '/tp?tp=tp03',
  },
  {
    id: 'ingenierie',
    title: 'Ingénierie Système',
    description: 'Store SysML/UML, exigences et traçabilité.',
    paths: ['/sysml'],
    openPath: '/sysml',
    level: 'Ingé',
    tpPath: '/tp',
  },
  {
    id: 'cao',
    title: 'Conception 3D / Code',
    description: 'CAO 3D et IDE de modèle avec exports maillage.',
    paths: ['/cad-3d', '/ide-3d', '/opencad'],
    openPath: '/opencad',
    level: 'Ingé',
    tpPath: '/tp',
  },
  {
    id: 'materiaux',
    title: 'Matériaux & Thermique',
    description: 'RDM des poutres et conduction des parois, calculées à la parade.',
    paths: ['/rdm-lab', '/thermal-lab'],
    openPath: '/rdm-lab',
    level: 'Spé',
    tpPath: '/tp?tp=tp05',
  },
  {
    id: 'tp',
    title: 'TP & Rapports',
    description: 'Cahier de laboratoire, QCM et exports A4.',
    paths: ['/tp', '/exports'],
    openPath: '/tp',
    level: 'Sup',
    tpPath: '/tp',
  },
] as const;

function ModuleLink({
  module,
  openPath,
  children,
}: {
  module: LabModule;
  openPath: string;
  children: string;
}) {
  if (openPath.includes('?')) return <a href={openPath}>{children}</a>;
  return <Link to={openPath || module.path}>{children}</Link>;
}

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
  const soon = visible.filter((module) => module.status === 'soon');
  const cards = DISCIPLINES.map((discipline) => {
    const modules = discipline.paths
      .map((path) => visible.find((module) => module.path === path))
      .filter((module): module is LabModule => Boolean(module));
    const readyCount = modules.filter((module) => module.status === 'ready').length;
    const status =
      readyCount === modules.length && modules.length > 0 ? 'Actif' : readyCount > 0 ? 'Bêta' : 'Bientôt';
    const primary = modules.find((module) => module.status === 'ready') ?? modules[0];
    return { ...discipline, modules, status, primary };
  });

  return (
    <section id="modules-catalog" aria-labelledby="modules" className="home-section bg-sunken/30">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-kicker">04 · Les ateliers</p>
            <h2 id="modules" className="home-section-title">
              Paillasses &amp; Laboratoires
            </h2>
            <p className="home-section-description">
              Un parcours projet, six disciplines, un niveau d’études et un TP prêt à lancer.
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
              {catalog.modules.filter((module) => module.status === 'ready').length}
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

        <ul className="home-module-grid">
          {cards.map((card) => (
            <li key={card.id} className="min-w-0">
              <article className="home-module-card engineering-reveal">
                <span className="home-module-card-top">
                  <span className="home-module-milestone">
                    {card.level} · {card.status}
                  </span>
                  <ArrowUpRight size={18} aria-hidden="true" className="text-ink-faint" />
                </span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {card.modules.map((module) => (
                    <ModuleLink
                      key={module.path}
                      module={module}
                      openPath={module.path === '/simlab' ? '/simlab?vue=automatique' : module.path}
                    >
                      {module.title}
                    </ModuleLink>
                  ))}
                </div>
                <span className="home-module-card-footer">
                  {card.primary ? (
                    <ModuleLink module={card.primary} openPath={card.openPath}>
                      Ouvrir le laboratoire
                    </ModuleLink>
                  ) : (
                    <span>Module en préparation</span>
                  )}
                  <a href={card.tpPath} className="inline-flex items-center gap-1 text-accent-ink">
                    TP prêt à lancer <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </span>
              </article>
            </li>
          ))}
        </ul>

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
