import { Button, Lamp } from '@kinetix/ui';
import { Menu, Search } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link } from '@/navigation';
import { describeHealth, useHealth } from '@/store/health';
import { BrandMark } from './brand-mark';
import ExplorerMenu from './explorer-menu';
import SoonMenu from './soon-menu';
import { ThemeToggle } from './theme-toggle';

const MobileMenu = lazy(() => import('./mobile-menu'));

/** Parcours principal : création 3D, projet, agents, simulations et comptes rendus. */
const NAV = [
  { path: '/blender', title: 'Blender 3D' },
  { path: '/workbench', title: 'Work & Build' },
  { path: '/agents', title: 'Agents IA' },
  { path: '/simlab', title: 'Simulations' },
  { path: '/tp', title: 'TP & Rapports' },
  { path: '/settings', title: 'Réglages' },
] as const;

export function Header({ onSearch }: { onSearch: () => void }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-header border-line border-b bg-sunken/95 shadow-sm backdrop-blur-xl">
      <div className="flex h-14 items-center gap-1 px-4 sm:px-6">
        <Link to="/" className="mr-4 flex items-center gap-2.5" aria-label="KINETIX LAB, accueil">
          <BrandMark />
          <span className="whitespace-nowrap font-extrabold font-wide text-[0.9375rem] tracking-tight">
            KINETIX LAB
          </span>
        </Link>
        <nav aria-label="Modules" className="hidden h-full items-center xl:flex">
          {NAV.map((module) => (
            <Link
              key={module.path}
              to={module.path}
              className="flex h-full items-center rounded-t-md border-transparent border-b-2 px-3 text-ink-muted text-sm transition-colors hover:bg-elevated hover:text-ink aria-[current=page]:border-accent aria-[current=page]:bg-elevated aria-[current=page]:text-ink"
            >
              {module.title}
            </Link>
          ))}
          <ExplorerMenu />
          <SoonMenu />
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <HealthLink />
          <Button
            variant="ghost"
            size="sm"
            onClick={onSearch}
            aria-label="Rechercher un module ou un mécanisme, Ctrl K"
            className="max-sm:hidden"
          >
            <Search size={16} aria-hidden="true" />
            <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-ink-faint text-[0.65rem] shadow-sm">
              Ctrl K
            </kbd>
          </Button>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ouvrir le menu"
            className="xl:hidden"
            onClick={() => setMenu(true)}
          >
            <Menu size={20} aria-hidden="true" />
          </Button>
        </div>
      </div>
      {menu && (
        <Suspense>
          <MobileMenu open={menu} onOpenChange={setMenu} />
        </Suspense>
      )}
    </header>
  );
}

function HealthLink() {
  const [label, tone] = describeHealth(useHealth());
  return (
    <Link
      to="/status"
      className="flex h-9 items-center gap-2 rounded-lg px-3 text-ink-muted text-sm transition-colors hover:bg-elevated hover:text-ink"
      title="Voir l'état du service"
    >
      <Lamp tone={tone} />
      <span className="max-sm:sr-only min-w-28 whitespace-nowrap">{label}</span>
    </Link>
  );
}
