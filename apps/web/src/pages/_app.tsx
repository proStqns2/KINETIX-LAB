import type { AppContext, AppProps } from 'next/app';
import NextApp from 'next/app';
import Head from 'next/head';
import { useEffect, useState } from 'react';
import { PageTransition } from '@/app/page-transition';
import { RouteLoading } from '@/app/route-loading';
import { Shell } from '@/app/shell';
import '@/styles.css';
import '@/features/home/home.css';
import '@/features/workflow/canvas.css';
import '@/shared/tp/tp.css';

// Le CSS de xyflow et uplot est importé par les composants qui en ont besoin
// (modeling/canvas, workflow/canvas, simlab/mechanics-console) pour ne pas le
// charger sur les pages qui n'utilisent ni graphes ni courbes.

const PAGE_TITLES: Record<string, string> = {
  '/': 'IA & science d’ingénieur',
  '/workbench': 'Work & Build',
  '/agents': 'Agents IA',
  '/simlab': 'Simulations',
  '/elec-lab': 'Circuit Lab',
  '/tp': 'TP & Rapports',
  '/settings': 'Réglages',
  '/design': 'Design & mouvement',
  '/spark': 'SI-Spark',
  '/system-design/modeling-agents': 'Modélisation par agents',
  '/system-design/modeling-agents/n8n': 'Importer un workflow n8n',
  '/system-design/modeling-agents/newflow': 'Importer un workflow NewFlow',
  '/status': 'État du service',
  '/sysml': 'SysML & UML',
  '/liaisons': 'Liaisons',
  '/cad-3d': 'CAO 3D',
  '/ide-3d': 'IDE 3D',
  '/opencad': 'OpenCAD',
  '/exports': 'Exports',
  '/system-design': 'Conception système',
  '/multi-work': 'Multi-ateliers',
  '/sysml-advanced': 'SysML avancé',
  '/404': 'Page introuvable',
};

function KinetixApp({ Component, pageProps, router }: AppProps) {
  const [storesReady, setStoresReady] = useState(false);

  useEffect(() => {
    let active = true;
    void import('@/store/sync')
      .then(({ synchronizeProjectStores }) => {
        synchronizeProjectStores();
        if (active) setStoresReady(true);
      })
      .catch((error: unknown) => {
        console.error('Synchronisation du projet indisponible.', error);
        if (active) setStoresReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const section = PAGE_TITLES[router.pathname] ?? 'Laboratoire';
  const title = router.pathname === '/' ? `KINETIX LAB — ${section}` : `${section} · KINETIX LAB`;

  return (
    <Shell>
      <Head>
        <title>{title}</title>
      </Head>
      <PageTransition path={router.asPath}>
        {storesReady ? <Component {...pageProps} /> : <RouteLoading />}
      </PageTransition>
    </Shell>
  );
}

// Le document request-scopé fournit le nonce CSP à chaque page Next.js.
KinetixApp.getInitialProps = async (context: AppContext) => {
  const props = await NextApp.getInitialProps(context);
  return { ...props };
};

export default KinetixApp;
