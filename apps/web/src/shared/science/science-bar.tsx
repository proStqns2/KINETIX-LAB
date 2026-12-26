import { Button } from '@kinetix/ui';
import { Search } from 'lucide-react';
import { useLab } from '@/store/lab';

const UNITS = ['mm/m', 'deg/rad', 'tr/min/rad/s', 'N·m'] as const;

/** Barre SI transverse ; les préférences sont partagées avec les champs des laboratoires. */
export function ScienceBar({ onSearch }: { onSearch: () => void }) {
  const mode = useLab((state) => state.scienceMode);
  const precision = useLab((state) => state.precision);
  const setMode = useLab((state) => state.setScienceMode);
  const setPrecision = useLab((state) => state.setPrecision);
  return (
    <section
      className="border-line border-b bg-surface px-4 py-2 sm:px-6"
      aria-label="Préférences scientifiques"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-mono text-ink-faint text-xs uppercase tracking-wide">Système SI</span>
        <ul className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Unités de conversion">
          {UNITS.map((unit) => (
            <li key={unit} className="font-mono text-ink-muted text-xs tnum">
              {unit}
            </li>
          ))}
        </ul>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label htmlFor="science-precision" className="text-ink-muted text-xs">
            Précision
          </label>
          <select
            id="science-precision"
            value={precision}
            onChange={(event) => setPrecision(Number(event.currentTarget.value))}
            className="h-8 rounded-md border border-line-strong bg-sunken px-2 font-mono text-xs tnum text-ink"
          >
            {[2, 3, 4, 6].map((value) => (
              <option key={value} value={value}>
                {value} chiffres
              </option>
            ))}
          </select>
          <fieldset className="flex rounded-md border border-line p-0.5">
            <legend className="sr-only">Mode scientifique</legend>
            {(
              [
                ['etudiant', 'Étudiant'],
                ['ingenieur', 'Ingénieur'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className={`rounded px-2 py-1 text-xs ${mode === id ? 'bg-sunken text-ink' : 'text-ink-muted'}`}
              >
                {label}
              </button>
            ))}
          </fieldset>
          <Button
            size="sm"
            variant="ghost"
            onClick={onSearch}
            aria-label="Rechercher globalement, Ctrl K"
            className="max-sm:hidden"
          >
            <Search size={14} aria-hidden="true" />
            <kbd className="font-mono text-xs">Ctrl K</kbd>
          </Button>
        </div>
      </div>
    </section>
  );
}
