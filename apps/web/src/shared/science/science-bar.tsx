import { Button } from '@kinetix/ui';
import { useLab } from '@/store/lab';

const UNITS = ['mm/m', 'deg/rad', 'tr/min/rad/s', 'N·m'] as const;
const PRECISIONS = [2, 3, 4, 6] as const;

/** Barre SI transverse ; les préférences sont partagées avec les champs des laboratoires. */
export function ScienceBar() {
  const mode = useLab((state) => state.scienceMode);
  const precision = useLab((state) => state.precision);
  const setMode = useLab((state) => state.setScienceMode);
  const setPrecision = useLab((state) => state.setPrecision);
  return (
    <section
      className="border-line border-b bg-surface px-4 py-2 sm:px-6"
      aria-label="Réglages scientifiques"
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
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <label htmlFor="science-precision" className="font-mono text-ink-muted text-xs">
            Précision
          </label>
          <select
            id="science-precision"
            value={precision}
            onChange={(event) => setPrecision(Number(event.currentTarget.value))}
            className="h-8 rounded-md border border-line-strong bg-sunken px-2 font-mono text-xs tnum text-ink"
          >
            {PRECISIONS.map((value) => (
              <option key={value} value={value}>
                {value} chiffres
              </option>
            ))}
          </select>
          <fieldset
            className="flex items-center gap-1 rounded-lg border border-line bg-sunken p-1"
            aria-label="Mode de lecture"
          >
            <legend className="sr-only">Mode de lecture</legend>
            {(['etudiant', 'ingenieur'] as const).map((value) => (
              <Button
                key={value}
                size="sm"
                variant={mode === value ? 'primary' : 'ghost'}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {value === 'etudiant' ? 'Étudiant' : 'Ingénieur'}
              </Button>
            ))}
          </fieldset>
        </div>
      </div>
    </section>
  );
}
