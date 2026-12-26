import { READY } from '@kinetix/lab-registry';
import { Button, Lamp } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { Menu, Search } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { describeHealth, useHealth } from '@/store/health';
import { BrandMark } from './brand-mark';
import { ThemeToggle } from './theme-toggle';

const MobileMenu = lazy(() => import('./mobile-menu'));
const ExplorerMenu = lazy(() => import('./explorer-menu'));
const SoonMenu = lazy(() => import('./soon-menu'));
const QUICK_PATHS = ['/spark', '/cinematique', '/agents'];
const NAV = READY.filter((module) => QUICK_PATHS.includes(module.path));

export function Header({ onSearch }: { onSearch: () => void }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-header border-line border-b bg-sunken">
      <div className="flex h-14 items-center gap-1 px-4 sm:px-6">
        <Link to="/" className="mr-4 flex items-center gap-2.5" aria-label="KINETIX LAB, accueil">
          <BrandMark />
          <span className="whitespace-nowrap font-extrabold font-wide text-[0.9375rem] tracking-tight">
            KINETIX LAB
          </span>
        </Link>
        <nav aria-label="Modules" className="hidden h-full items-center xl:flex">
          {NAV.map((m) => (
            <Link
              key={m.path}
              to={m.path}
              className="flex h-full items-center border-transparent border-b-2 px-2 text-ink-muted text-sm hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink"
            >
              {m.title}
            </Link>
          ))}
          <Suspense fallback={null}>
            <ExplorerMenu />
            <SoonMenu />
          </Suspense>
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
            <kbd className="font-mono text-ink-faint text-xs">Ctrl K</kbd>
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
      className="flex h-9 items-center gap-2 rounded-md px-2.5 text-ink-muted text-sm hover:bg-elevated hover:text-ink"
      title="Voir l'état du service"
    >
      <Lamp tone={tone} />
      <span className="max-sm:sr-only">{label}</span>
    </Link>
  );
}
