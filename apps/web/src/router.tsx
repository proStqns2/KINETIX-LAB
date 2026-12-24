import { findMechanism, type Params } from '@kinetix/domain-kinematics';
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
  [param: string]: string | number | undefined;
}

/** Ne garde que les clés du mécanisme demandé ; le reste de l'adresse est ignoré. */
const sparkSearch = (raw: Record<string, unknown>): SparkSearch => {
  const def = findMechanism(String(raw.m ?? ''));
  if (!def) return {};
  const params: Params = {};
  for (const { id } of def.params) {
    const value = Number(raw[id]);
    if (raw[id] !== undefined && Number.isFinite(value)) params[id] = value;
  }
  return { m: def.id, ...params };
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
