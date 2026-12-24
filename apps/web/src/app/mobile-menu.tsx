import { READY, SOON } from '@kinetix/lab-registry';
import { Badge, Dialog } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Menu" layout="side">
      <nav aria-label="Tous les modules" className="p-3">
        {[...READY, ...SOON].map((m) => (
          <Link
            key={m.path}
            to={m.path}
            onClick={() => onOpenChange(false)}
            className="flex min-h-11 items-center justify-between gap-3 rounded-md px-3 hover:bg-elevated aria-[current=page]:bg-elevated"
          >
            <span className={m.status === 'soon' ? 'text-ink-muted' : 'font-medium'}>{m.title}</span>
            {m.status === 'soon' && <Badge>bientôt</Badge>}
          </Link>
        ))}
      </nav>
    </Dialog>
  );
}
