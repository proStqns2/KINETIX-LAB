import { createRouter, RouterProvider } from '@tanstack/react-router';
import { lazy, Suspense, type ComponentType } from 'react';
import { Shell } from '@/app/shell';
import { RouteLoading } from '@/app/route-loading';

/** Chargement lazy des ateliers : chaque route se charge sur demande. */
type PageModule = () => Promise<{ default: ComponentType }>;

/** Génère un composant de route qui charge la feature sur demande. */
function lazyRoute(load: PageModule): ComponentType {
  const Page = lazy(load);
  return function Route() {
    return (
      <Suspense fallback={<RouteLoading />}>
        <Page />
      </Suspense>
    );
  };
}

const routeTree = [
  {
    path: '/',
    component: Shell,
    children: [
      { index: true, component: lazyRoute(() => import('@/features/home/page')) },
      { path: 'spark', component: lazyRoute(() => import('@/features/spark/page')) },
      { path: 'cad-3d', component: lazyRoute(() => import('@/features/cad-3d/page')) },
      { path: 'sysml', component: lazyRoute(() => import('@/features/modeling/page')) },
      { path: 'sysml-advanced', component: lazyRoute(() => import('@/features/soon/page')) },
      { path: 'agents', component: lazyRoute(() => import('@/features/agents/page')) },
      { path: 'elec-lab', component: lazyRoute(() => import('@/features/elec-lab/page')) },
      { path: 'rdm-lab', component: lazyRoute(() => import('@/features/rdm-lab/page')) },
      { path: 'thermal-lab', component: lazyRoute(() => import('@/features/thermal-lab/page')) },
      { path: 'tp', component: lazyRoute(() => import('@/features/tp/page')) },
      { path: 'exports', component: lazyRoute(() => import('@/features/exports/page')) },
      { path: 'liaisons', component: lazyRoute(() => import('@/features/liaisons/page')) },
      { path: 'settings', component: lazyRoute(() => import('@/features/settings/page')) },
      { path: 'status', component: lazyRoute(() => import('@/features/status/page')) },
      { path: 'robotics-sim', component: lazyRoute(() => import('@/features/robotics-sim/page')) },
      {
        path: 'electronics-spark',
        component: lazyRoute(() => import('@/features/electronics-spark/page')),
      },
      {
        path: 'learn-3d-modeling',
        component: lazyRoute(() => import('@/features/learn-3d-modeling/page')),
      },
      {
        path: 'mechanical-agent',
        component: lazyRoute(() => import('@/features/mechanical-agent/page')),
      },
      { path: 'modeling', component: lazyRoute(() => import('@/features/modeling-studio/page')) },
      { path: 'blender', component: lazyRoute(() => import('@/features/blender-studio/page')) },
      { path: 'workbench', component: lazyRoute(() => import('@/features/workbench/page')) },
      // Ateliers 3D lourds (Three.js / Monaco / manifold) : badge « bientôt » en attente
      // de migration du moteur de build. Aucune simulation factice : page explicite.
      { path: 'ide-3d', component: lazyRoute(() => import('@/features/soon/page')) },
      { path: 'opencad', component: lazyRoute(() => import('@/features/soon/page')) },
      { path: 'design', component: lazyRoute(() => import('@/features/soon/page')) },
      { path: 'simlab', component: lazyRoute(() => import('@/features/soon/page')) },
      { path: 'multi-work', component: lazyRoute(() => import('@/features/soon/page')) },
      { path: 'system-design', component: lazyRoute(() => import('@/features/soon/page')) },
      {
        path: 'system-design/modeling-agents',
        component: lazyRoute(() => import('@/features/workflow/page')),
      },
      {
        path: 'system-design/modeling-agents/n8n',
        component: lazyRoute(() => import('@/features/workflow/n8n-page')),
      },
      {
        path: 'system-design/modeling-agents/newflow',
        component: lazyRoute(() => import('@/features/workflow/newflow-page')),
      },
      { path: '*', component: lazyRoute(() => import('@/features/soon/page')) },
    ],
  },
];

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

export function AppRouter() {
  return <RouterProvider router={router} />;
}
