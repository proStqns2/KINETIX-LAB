import { READY, SOON } from '@kinetix/lab-registry';
import { MODULE_CATEGORIES } from '@kinetix/lab-registry/categories';
import { Badge, Dialog } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  const modules = [...READY, ...SOON];
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Menu" layout="side">
      <nav aria-label="Tous les modules" className="p-3">
        {MODULE_CATEGORIES.map((group) => {
          const groupModules = modules.filter((module) => module.category === group.id);
          if (groupModules.length === 0) return null;
          return (
            <section key={group.id} className="mb-5 last:mb-0">
              <h2 className="px-3 py-2 font-mono text-ink-faint text-xs uppercase tracking-wide">
                {group.label}
              </h2>
              {groupModules.map((module) => (
                <Link
                  key={module.path}
                  to={module.path}
                  onClick={() => onOpenChange(false)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-md px-3 hover:bg-elevated aria-[current=page]:bg-elevated"
                >
                  <span className={module.status === 'soon' ? 'text-ink-muted' : 'font-medium'}>
                    {module.title}
                  </span>
                  {module.status === 'soon' && <Badge>bientôt</Badge>}
                </Link>
              ))}
            </section>
          );
        })}
      </nav>
    </Dialog>
  );
}
