import { findMechanism, type Params, type Space } from '@kinetix/domain-kinematics';
import { SOON } from '@kinetix/lab-registry';
import { parseLabSearch } from '@kinetix/modeling-core/bridge';
import { createRootRoute, createRoute, createRouter, lazyRouteComponent } from '@tanstack/react-router';
import { NotFound, RouteError } from './app/errors';
import { Shell } from './app/shell';
import { HomePage } from './features/home/page';

const root = createRootRoute({ component: Shell, notFoundComponent: NotFound });

export interface SparkSearch {
  /** Identifiant du mécanisme ; ses dimensions suivent, une par clé. */
  m?: string;
  /** Hypothèse non défaut conservée dans le lien partagé. */
  space?: Space;
  /** Rejouer l’intro sans la perdre pendant la synchronisation de l'adresse. */
  intro?: '1';
  [param: string]: string | number | undefined;
}

/** Ne garde que les clés du mécanisme demandé ; le reste de l'adresse est ignoré. */
const sparkSearch = (raw: Record<string, unknown>): SparkSearch => {
  const def = findMechanism(String(raw.m ?? ''));
  const intro = raw.intro === '1' ? ('1' as const) : undefined;
  if (!def) return intro ? { intro } : {};
  const params: Params = {};
  for (const { id } of def.params) {
    const value = Number(raw[id]);
    if (raw[id] !== undefined && Number.isFinite(value)) params[id] = value;
  }
  const requestedSpace = raw.space === 'plan' || raw.space === 'spatial' ? raw.space : undefined;
  const space = requestedSpace && requestedSpace !== def.space ? requestedSpace : undefined;
  return { m: def.id, ...params, ...(space ? { space } : {}), ...(intro ? { intro } : {}) };
};
const cadSearch = (raw: Record<string, unknown>): SparkSearch => {
  const base = sparkSearch(raw);
  if (!base.m) return {};
  const theta = Number(raw.theta);
  return { ...base, ...(raw.theta !== undefined && Number.isFinite(theta) ? { theta } : {}) };
};
const idSearch = (raw: Record<string, unknown>): { id?: string } =>
  typeof raw.id === 'string' ? { id: raw.id } : {};

const home = createRoute({ getParentRoute: () => root, path: '/', component: HomePage });
const spark = createRoute({
  getParentRoute: () => root,
  path: '/spark',
  validateSearch: sparkSearch,
  component: lazyRouteComponent(() => import('./features/spark/page')),
});
const agents = createRoute({
  getParentRoute: () => root,
  path: '/agents',
  validateSearch: idSearch,
  component: lazyRouteComponent(() => import('./features/agents/page')),
});
const workflow = createRoute({
  getParentRoute: () => root,
  path: '/system-design/modeling-agents',
  validateSearch: idSearch,
  component: lazyRouteComponent(() => import('./features/workflow/page')),
});
const workflowN8n = createRoute({
  getParentRoute: () => root,
  path: '/system-design/modeling-agents/n8n',
  component: lazyRouteComponent(() => import('./features/workflow/n8n-page')),
});
const workflowNewflow = createRoute({
  getParentRoute: () => root,
  path: '/system-design/modeling-agents/newflow',
  component: lazyRouteComponent(() => import('./features/workflow/newflow-page')),
});
const status = createRoute({
  getParentRoute: () => root,
  path: '/status',
  component: lazyRouteComponent(() => import('./features/status/page')),
});
const modeling = createRoute({
  getParentRoute: () => root,
  path: '/sysml',
  validateSearch: (raw: Record<string, unknown>) => {
    try {
      return parseLabSearch(raw);
    } catch (error) {
      console.error('URL du laboratoire SysML/UML refusée.', error);
      throw error;
    }
  },
  component: lazyRouteComponent(() => import('./features/modeling/page')),
});
const cad3d = createRoute({
  getParentRoute: () => root,
  path: '/cad-3d',
  validateSearch: cadSearch,
  component: lazyRouteComponent(() => import('./features/cad-3d/page')),
});
const ide3d = createRoute({
  getParentRoute: () => root,
  path: '/ide-3d',
  component: lazyRouteComponent(() => import('./features/ide-3d/page')),
});
const openCad = createRoute({
  getParentRoute: () => root,
  path: '/opencad',
  component: lazyRouteComponent(() => import('./features/ide-3d/page')),
});
const simlab = createRoute({
  getParentRoute: () => root,
  path: '/simlab',
  validateSearch: (raw: Record<string, unknown>): { vue?: 'automatique' } => ({
    ...(raw.vue === 'automatique' ? { vue: 'automatique' as const } : {}),
  }),
  component: lazyRouteComponent(() => import('./features/simlab/page')),
});
const cinematique = createRoute({
  getParentRoute: () => root,
  path: '/cinematique',
  component: lazyRouteComponent(() => import('./features/cinematique/page')),
});
const liaisons = createRoute({
  getParentRoute: () => root,
  path: '/liaisons',
  component: lazyRouteComponent(() => import('./features/liaisons/page')),
});
const elecLab = createRoute({
  getParentRoute: () => root,
  path: '/elec-lab',
  validateSearch: (raw: Record<string, unknown>): { circuit?: string } => ({
    ...(typeof raw.circuit === 'string' ? { circuit: raw.circuit } : {}),
  }),
  component: lazyRouteComponent(() => import('./features/elec-lab/page')),
});
const tp = createRoute({
  getParentRoute: () => root,
  path: '/tp',
  validateSearch: (raw: Record<string, unknown>): { tp?: 'tp01' | 'tp02' | 'tp03' | 'tp04' } => ({
    ...(raw.tp === 'tp01' || raw.tp === 'tp02' || raw.tp === 'tp03' || raw.tp === 'tp04'
      ? { tp: raw.tp }
      : {}),
  }),
  component: lazyRouteComponent(() => import('./features/tp/page')),
});
const exports = createRoute({
  getParentRoute: () => root,
  path: '/exports',
  component: lazyRouteComponent(() => import('./features/exports/page')),
});
const settings = createRoute({
  getParentRoute: () => root,
  path: '/settings',
  component: lazyRouteComponent(() => import('./features/settings/page')),
});
const workbench = createRoute({
  getParentRoute: () => root,
  path: '/workbench',
  validateSearch: (raw: Record<string, unknown>): { project?: string } => ({
    ...(typeof raw.project === 'string' ? { project: raw.project } : {}),
  }),
  component: lazyRouteComponent(() => import('./features/workbench/page')),
});
const SoonPage = lazyRouteComponent(() => import('./features/soon/page'));
const upcoming = SOON.map((m) =>
  createRoute({ getParentRoute: () => root, path: m.path, component: SoonPage }),
);

export const router = createRouter({
  routeTree: root.addChildren([
    home,
    spark,
    agents,
    workflow,
    workflowN8n,
    workflowNewflow,
    status,
    modeling,
    cad3d,
    ide3d,
    openCad,
    simlab,
    cinematique,
    liaisons,
    elecLab,
    tp,
    exports,
    settings,
    workbench,
    ...upcoming,
  ]),
  defaultPreload: 'intent',
  defaultErrorComponent: RouteError,
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
