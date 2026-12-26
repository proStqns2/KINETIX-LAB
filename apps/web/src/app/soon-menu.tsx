import { SOON } from '@kinetix/lab-registry';
import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import { NavigationMenu } from 'radix-ui';

/** Liste de liens, et non un menu d'actions : `NavigationMenu` donne la bonne sémantique au clavier. */
export default function SoonMenu() {
  return (
    <NavigationMenu.Root
      className="relative h-full [&>div]:h-full"
      aria-label="Modules à venir"
      delayDuration={120}
    >
      <NavigationMenu.List className="h-full">
        <NavigationMenu.Item className="h-full">
          <NavigationMenu.Trigger className="flex h-full items-center gap-1 border-transparent border-b-2 px-2 text-ink-muted text-sm hover:text-ink data-[state=open]:text-ink">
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
