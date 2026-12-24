import { LIBRARY } from '@kinetix/domain-kinematics';
import { MODULES } from '@kinetix/lab-registry';
import { Dialog } from '@kinetix/ui';
import { useNavigate } from '@tanstack/react-router';
import { Command } from 'cmdk';
import { useLab } from '@/store/lab';

const ITEM =
  'flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md px-3 text-sm data-[selected=true]:bg-elevated';
const GROUP =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-ink-faint [&_[cmdk-group-heading]]:text-xs';

export default function Palette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const openModel = useLab((s) => s.open);
  const theme = useLab((s) => s.theme);
  const setTheme = useLab((s) => s.setTheme);
  const act = (action: () => void) => {
    onOpenChange(false);
    action();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Aller à">
      <Command label="Rechercher un module ou un mécanisme" className="p-2">
        <Command.Input
          autoFocus
          placeholder="Un module, un mécanisme…"
          className="h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-base outline-none placeholder:text-ink-faint focus:border-accent"
        />
        <Command.List className="mt-1">
          <Command.Empty className="px-3 py-6 text-center text-ink-muted text-sm">
            Aucun résultat.
          </Command.Empty>
          <Command.Group heading="Modules" className={GROUP}>
            {MODULES.map((m) => (
              <Command.Item
                key={m.path}
                value={`${m.title} ${m.summary}`}
                className={ITEM}
                onSelect={() => act(() => void navigate({ to: m.path }))}
              >
                {m.title}
                <span className="text-ink-faint text-xs">{m.status === 'soon' ? 'bientôt' : m.path}</span>
              </Command.Item>
            ))}
          </Command.Group>
          <Command.Group heading="Mécanismes" className={GROUP}>
            {LIBRARY.map((d) => (
              <Command.Item
                key={d.id}
                value={`${d.name} ${d.aliases.join(' ')}`}
                className={ITEM}
                onSelect={() =>
                  act(() => {
                    openModel(d.id);
                    void navigate({ to: '/spark' });
                  })
                }
              >
                {d.name}
              </Command.Item>
            ))}
          </Command.Group>
          <Command.Group heading="Affichage" className={GROUP}>
            <Command.Item
              value="thème clair sombre cathédrale studio"
              className={ITEM}
              onSelect={() => act(() => setTheme(theme === 'studio' ? 'cathedrale' : 'studio'))}
            >
              {theme === 'studio' ? 'Thème clair Cathédrale' : 'Thème sombre Studio Grid'}
            </Command.Item>
          </Command.Group>
        </Command.List>
      </Command>
    </Dialog>
  );
}
