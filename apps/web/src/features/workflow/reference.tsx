import { Badge } from '@kinetix/ui';
import { Link, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';

const LINKS = [
  { to: '/system-design/modeling-agents', label: 'Éditeur' },
  { to: '/system-design/modeling-agents/n8n', label: 'Modèles n8n' },
  { to: '/system-design/modeling-agents/newflow', label: 'NewFlow' },
] as const;

/** Ressources du même atelier ; l'adresse canonique de l'éditeur ne change pas. */
export function ReferenceNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav
      aria-label="Ressources Modeling Agents"
      className="flex flex-wrap gap-1 border-line border-b bg-canvas/80 px-4 py-2"
    >
      {LINKS.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          aria-current={
            path === '/system-design/modeling-agents' && link.to === '/system-design/modeling-agents'
              ? 'page'
              : undefined
          }
          className="rounded-md px-3 py-2 text-ink-muted text-sm hover:bg-elevated hover:text-ink aria-[current=page]:bg-elevated aria-[current=page]:text-ink"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

interface ReferenceLayoutProps {
  title: string;
  description: string;
  badges: ReactNode;
  children: ReactNode;
}

export function ReferenceLayout({ title, description, badges, children }: ReferenceLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-[72rem] px-4 py-6 sm:px-6">
      <ReferenceNav />
      <header className="py-6">
        <div className="flex flex-wrap items-center gap-2">{badges}</div>
        <h1 className="mt-3 font-bold font-wide text-3xl">{title}</h1>
        <p className="mt-2 max-w-[48rem] text-ink-muted">{description}</p>
      </header>
      {children}
    </div>
  );
}

export function ReferenceBadge({ children }: { children: ReactNode }) {
  return <Badge tone="neutral">{children}</Badge>;
}
