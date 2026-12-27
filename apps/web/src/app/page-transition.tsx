import type { ReactNode } from 'react';

/** Une entrée de page par chemin, sans réinitialiser les ateliers lors d'un changement de query. */
export function PageTransition({ path, children }: { path: string; children: ReactNode }) {
  const pathname = path.split('?')[0] || '/';
  return (
    <div key={pathname} className="page-transition flex min-w-0 flex-1 flex-col">
      {children}
    </div>
  );
}
