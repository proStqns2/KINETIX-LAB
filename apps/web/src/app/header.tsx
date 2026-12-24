import { READY, SOON } from '@kinetix/lab-registry';
import { Button, Lamp } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ChevronDown, Menu, Search } from 'lucide-react';
import { NavigationMenu } from 'radix-ui';
import { lazy, Suspense, useState } from 'react';
import { describeHealth, useHealth } from '@/store/health';
import { ThemeToggle } from './theme-toggle';

const MobileMenu = lazy(() => import('./mobile-menu'));
const NAV = READY.filter((m) => m.path !== '/status');

const Mark = () => (
  <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" fill="none">
    <path
      d="M12.5 15 9 23.500M19.500 15 23 23.500M6.500 24h19M10 27.500l2.500-3.500M15 27.500l2.500-3.500M20 27.500l2.500-3.500"
      stroke="var(--k-ink-muted)"
      strokeWidth="2"
    />
    <circle cx="16" cy="11" r="5" stroke="var(--k-accent)" strokeWidth="2.800" />
  </svg>
);

export function Header({ onSearch }: { onSearch: () => void }) {
  const [menu, setMenu] = useState(false);
  return (
    <header className="sticky top-0 z-header border-line border-b bg-sunken">
      <div className="flex h-14 items-center gap-1 px-4 sm:px-6">
        <Link to="/" className="mr-4 flex items-center gap-2.5" aria-label="KINETIX LAB, accueil">
          <Mark />
          <span className="font-extrabold font-wide text-[0.9375rem] tracking-tight">KINETIX LAB</span>
        </Link>
        <nav aria-label="Modules" className="hidden h-full items-center xl:flex">
          {NAV.map((m) => (
            <Link
              key={m.path}
              to={m.path}
              className="flex h-full items-center border-transparent border-b-2 px-3 text-ink-muted text-sm hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink"
            >
              {m.title}
            </Link>
          ))}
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

/** Liste de liens, et non un menu d'actions : `NavigationMenu` donne la bonne sémantique au clavier. */
function SoonMenu() {
  return (
    <NavigationMenu.Root
      className="relative h-full [&>div]:h-full"
      aria-label="Modules à venir"
      delayDuration={120}
    >
      <NavigationMenu.List className="h-full">
        <NavigationMenu.Item className="h-full">
          <NavigationMenu.Trigger className="flex h-full items-center gap-1 border-transparent border-b-2 px-3 text-ink-muted text-sm hover:text-ink data-[state=open]:text-ink">
            À venir
            <ChevronDown size={14} aria-hidden="true" />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content className="absolute top-full left-0 z-popover w-72 rounded-lg border border-line bg-surface p-1.5 text-ink shadow-2xl">
            <ul>
              {SOON.map((m) => (
                <li key={m.path}>
                  <NavigationMenu.Link asChild>
                    <Link
                      to={m.path}
                      className="flex h-9 items-center justify-between rounded-md px-2.5 text-sm hover:bg-elevated"
                    >
                      {m.title}
                      <span className="text-ink-muted text-xs">bientôt · {m.milestone}</span>
                    </Link>
                  </NavigationMenu.Link>
                </li>
              ))}
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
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
