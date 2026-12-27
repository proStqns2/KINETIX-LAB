import { MEDIA } from '@/lib/media';
import { useNavigate, useSearch } from '@/navigation';
import { PageBackdrop } from '@/shared/page-backdrop';
import { ControlWorkspace } from './control-workspace';
import { MechanicsConsole } from './mechanics-console';

/** Le laboratoire conserve la console cinématique existante et expose SLCI dans une vue dédiée. */
export default function SimLabPage() {
  const search = useSearch({ from: '/simlab' });
  const navigate = useNavigate({ from: '/simlab' });
  const view = search.vue === 'automatique' ? 'automatique' : 'mécanique';
  const choose = (next: 'mécanique' | 'automatique') => {
    void navigate({
      search:
        next === 'automatique' ? { ...search, vue: 'automatique' as const } : { ...search, vue: undefined },
      replace: true,
      resetScroll: false,
    });
  };

  return (
    <div className="relative isolate flex min-h-full flex-1 flex-col">
      <PageBackdrop image={MEDIA.simulationBackground} className="page-backdrop-visible" priority />
      <nav
        aria-label="Espaces SI-SimLab"
        className="relative z-10 flex flex-wrap gap-2 border-line border-b bg-sunken/85 px-4 py-3 backdrop-blur-md sm:px-6"
      >
        <button
          type="button"
          aria-pressed={view === 'mécanique'}
          onClick={() => choose('mécanique')}
          className={`rounded-md px-3 py-2 text-sm ${view === 'mécanique' ? 'bg-surface text-ink' : 'text-ink-muted'}`}
        >
          Console de mécanique
        </button>
        <button
          type="button"
          aria-pressed={view === 'automatique'}
          onClick={() => choose('automatique')}
          className={`rounded-md px-3 py-2 text-sm ${view === 'automatique' ? 'bg-surface text-ink' : 'text-ink-muted'}`}
        >
          Automatique / SLCI
        </button>
      </nav>
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        {view === 'automatique' ? <ControlWorkspace /> : <MechanicsConsole />}
      </div>
    </div>
  );
}
