import { lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
import { useRouterState } from '@/navigation';
import { ScienceBar } from '@/shared/science/science-bar';
import { Footer } from './footer';
import { Header } from './header';
import { NoticeArea } from './notice';

const Palette = lazy(() => import('./palette'));

/** Les ateliers plein écran gèrent leur propre défilement et n'ont pas de pied de page. */
const FULLSCREEN = ['/system-design/modeling-agents'];

export function Shell({ children }: { children: ReactNode }) {
  const [palette, setPalette] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')) {
        e.preventDefault();
        setPalette((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-toast focus:rounded-md focus:bg-elevated focus:px-4 focus:py-2"
      >
        Aller au contenu
      </a>
      <Header onSearch={() => setPalette(true)} />
      <ScienceBar />
      <main id="contenu" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
        {children}
      </main>
      {!FULLSCREEN.includes(path) && <Footer />}
      <NoticeArea />
      {palette && (
        <Suspense>
          <Palette open={palette} onOpenChange={setPalette} />
        </Suspense>
      )}
    </div>
  );
}
