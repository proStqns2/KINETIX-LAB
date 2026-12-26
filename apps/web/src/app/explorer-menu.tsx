import { READY } from '@kinetix/lab-registry';
import { MODULE_CATEGORIES } from '@kinetix/lab-registry/categories';
import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import { NavigationMenu } from 'radix-ui';

/** Tous les ateliers disponibles, rangés par usage au lieu d'une longue rangée de liens. */
export default function ExplorerMenu() {
  return (
    <NavigationMenu.Root
      className="relative h-full [&>div]:h-full"
      aria-label="Explorer les modules"
      delayDuration={120}
    >
      <NavigationMenu.List className="h-full">
        <NavigationMenu.Item className="h-full">
          <NavigationMenu.Trigger className="flex h-full items-center gap-1 border-transparent border-b-2 px-2 text-ink-muted text-sm hover:text-ink data-[state=open]:text-ink">
            Explorer
            <ChevronDown size={14} aria-hidden="true" />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content className="absolute top-full left-0 z-popover max-h-[70vh] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-lg border border-line bg-surface p-3 pb-4 text-ink shadow-2xl">
            {MODULE_CATEGORIES.map((group) => {
              const modules = READY.filter((module) => module.category === group.id);
              if (modules.length === 0) return null;
              return (
                <section key={group.id} className="mb-3 last:mb-0">
                  <h2 className="px-2 py-1 font-mono text-ink-faint text-xs uppercase tracking-wide">
                    {group.label}
                  </h2>
                  <ul>
                    {modules.map((module) => (
                      <li key={module.path}>
                        <NavigationMenu.Link asChild>
                          <Link to={module.path} className="block rounded-md px-2 py-2 hover:bg-elevated">
                            <span className="block text-sm font-medium">{module.title}</span>
                            <span className="mt-0.5 block text-ink-muted text-xs">{module.summary}</span>
                          </Link>
                        </NavigationMenu.Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
}
