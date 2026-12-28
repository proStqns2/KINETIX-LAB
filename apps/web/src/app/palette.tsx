import { LIBRARY } from '@kinetix/domain-kinematics';
import { MODULES } from '@kinetix/lab-registry';
import { Dialog } from '@kinetix/ui';
import { Command, defaultFilter } from 'cmdk';
import { useMemo, useState } from 'react';
import { useNavigate } from '@/navigation';
import { useLab } from '@/store/lab';

const ITEM =
  'flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md px-3 text-sm data-[selected=true]:bg-elevated';
const GROUP =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-ink-faint [&_[cmdk-group-heading]]:text-xs';

type GroupName = 'Modules' | 'Mécanismes' | 'Affichage';

type PaletteItem = {
  group: GroupName;
  value: string;
  keywords: string[];
  label: string;
  hint?: string;
  action: () => void;
};

const GROUPS: readonly GroupName[] = ['Modules', 'Mécanismes', 'Affichage'];

/** Classe les résultats sans dépendre de la sélection conservée par cmdk pendant la frappe. */
const rank = (items: readonly PaletteItem[], query: string) =>
  items
    .map((item) => ({ item, score: query ? defaultFilter(item.value, query, item.keywords) : 0 }))
    .filter((entry) => !query || entry.score > 0)
    .sort((a, b) => b.score - a.score);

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
  const [search, setSearch] = useState('');
  const [value, setValue] = useState<string>();

  const act = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  const items = useMemo<PaletteItem[]>(
    () => [
      ...MODULES.map((m) => ({
        group: 'Modules' as const,
        value: m.title,
        keywords: [m.summary, m.path],
        label: m.title,
        hint: m.status === 'soon' ? 'bientôt' : m.path,
        action: () => {
          if (/\.html(?:[?#]|$)/i.test(m.path) || /^https?:\/\//i.test(m.path) || m.path.startsWith('//')) {
            window.location.assign(m.path);
            return;
          }
          void navigate({ to: m.path });
        },
      })),
      ...LIBRARY.map((d) => ({
        group: 'Mécanismes' as const,
        value: d.name,
        keywords: [d.id, ...d.aliases],
        label: d.name,
        action: () => {
          openModel(d.id);
          void navigate({ to: '/spark' });
        },
      })),
      {
        group: 'Affichage' as const,
        value: 'thème clair sombre cathédrale studio',
        keywords: [],
        label: theme === 'studio' ? 'Thème clair Cathédrale' : 'Thème sombre Studio Grid',
        action: () => setTheme(theme === 'studio' ? 'cathedrale' : 'studio'),
      },
    ],
    [navigate, openModel, theme, setTheme],
  );

  const onSearchChange = (query: string) => {
    setSearch(query);
    // Entrée ouvre le meilleur résultat, même si la frappe arrive en une seule fois.
    setValue(rank(items, query)[0]?.item.value);
  };

  const ranked = useMemo(() => rank(items, search), [items, search]);
  const groups = useMemo(
    () =>
      GROUPS.map((name) => ({
        name,
        entries: ranked.filter((entry) => entry.item.group === name),
      }))
        .filter((group) => group.entries.length > 0)
        .sort((a, b) => (b.entries[0]?.score ?? 0) - (a.entries[0]?.score ?? 0)),
    [ranked],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Aller à">
      <Command
        label="Rechercher un module ou un mécanisme"
        className="p-2 pb-5"
        value={value}
        onValueChange={setValue}
      >
        <Command.Input
          autoFocus
          placeholder="Un module, un mécanisme…"
          value={search}
          onValueChange={onSearchChange}
          className="h-11 w-full rounded-md border border-line-strong bg-sunken px-3 text-base outline-none placeholder:text-ink-faint focus:border-accent"
        />
        <Command.List className="mt-1 max-h-[calc(76vh-9rem)] scroll-pb-4 overflow-y-auto pb-6">
          <Command.Empty className="px-3 py-6 text-center text-ink-muted text-sm">
            Aucun résultat.
          </Command.Empty>
          {groups.map((group) => (
            <Command.Group key={group.name} heading={group.name} className={GROUP}>
              {group.entries.map(({ item }) => (
                <Command.Item
                  key={`${item.group}:${item.value}`}
                  value={item.value}
                  keywords={item.keywords}
                  className={ITEM}
                  onSelect={() => act(item.action)}
                >
                  {item.label}
                  {item.hint ? <span className="text-ink-faint text-xs">{item.hint}</span> : null}
                </Command.Item>
              ))}
            </Command.Group>
          ))}
        </Command.List>
      </Command>
    </Dialog>
  );
}
