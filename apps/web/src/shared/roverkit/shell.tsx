import { Badge, type Tone } from '@kinetix/ui';
import type { ReactNode } from 'react';
import type { MediaEntry } from '@/lib/media';
import { PageBackdrop } from '@/shared/page-backdrop';

/**
 * Shell de page « RoverKit » : bandeau titre, colonne gauche (BOM + workbench),
 * bac central (simulateur), colonne droite (serial monitor + specs). Réutilisé
 * par les 5 nouvelles pages pour un visuel et une structure cohérents.
 */
export interface RoverkitShellProps {
  title: string;
  subtitle: string;
  badge?: { label: string; tone?: Tone };
  background: MediaEntry;
  /** Colonne gauche : liste des composants / pièces (BOM) et étapes. */
  left: ReactNode;
  /** Bac central : simulateur ou vue interactive. */
  center: ReactNode;
  /** Colonne droite : serial monitor, specs, lectures. */
  right: ReactNode;
  children?: ReactNode;
}

export function RoverkitShell({
  title,
  subtitle,
  badge,
  background,
  left,
  center,
  right,
  children,
}: RoverkitShellProps) {
  return (
    <div className="engineering-surface relative isolate flex min-h-full flex-1 flex-col">
      <PageBackdrop image={background} priority />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <header className="border-line border-b bg-sunken/85 px-4 py-4 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                {badge ? <Badge tone={badge.tone ?? 'ok'}>{badge.label}</Badge> : null}
              </div>
              <h1 className="mt-2 font-bold font-wide text-2xl">{title}</h1>
              <p className="mt-1 max-w-3xl text-ink-muted text-sm">{subtitle}</p>
            </div>
          </div>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)_15rem]">
          <aside className="modeling-scroll border-line overflow-y-auto border-b bg-sunken/40 lg:border-b-0 lg:border-r">
            {left}
          </aside>
          <main className="flex min-h-0 flex-col">{center}</main>
          <aside className="modeling-scroll border-line overflow-y-auto border-b bg-sunken/40 lg:border-b-0 lg:border-l">
            {right}
          </aside>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Section d'un panneau RoverKit : titre, description, contenu. */
export function RoverkitSection({
  id,
  title,
  description,
  count,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="border-line border-b p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="font-semibold text-sm uppercase tracking-wide">
          {title}
        </h2>
        {count !== undefined ? <span className="font-mono text-xs text-ink-faint">{count}</span> : null}
      </div>
      {description ? <p className="mt-1 text-ink-muted text-xs">{description}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Ligne d'un état de composant dans un BOM. */
export function BomRow({
  checked,
  name,
  detail,
  onToggle,
}: {
  checked: boolean;
  name: string;
  detail?: string;
  onToggle?: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated ${
          checked ? 'text-ink' : 'text-ink-faint line-through'
        }`}
        aria-pressed={checked}
      >
        <span
          className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-xs ${
            checked ? 'border-accent bg-accent text-white' : 'border-line-strong bg-sunken'
          }`}
        >
          {checked ? '✓' : ''}
        </span>
        <span className="min-w-0">
          <span className="block">{name}</span>
          {detail ? <span className="block text-ink-faint text-xs">{detail}</span> : null}
        </span>
      </button>
    </li>
  );
}
