import { THEMES, type ThemeId } from '@kinetix/tokens';
import { Badge, Button } from '@kinetix/ui';
import { useState } from 'react';
import { download } from '@/lib/download';
import { MOTION_LABELS, MOTION_PREFERENCES, type MotionPreference } from '@/shared/preferences';
import { useReducedMotion } from '@/shared/use-reduced-motion';
import { useLab } from '@/store/lab';

const THEME_LABELS: Readonly<Record<ThemeId, string>> = {
  studio: 'Studio Grid',
  cathedrale: 'Cathédrale',
};

const MOTION_DESCRIPTIONS: Readonly<Record<MotionPreference, string>> = {
  system: 'Respecter le réglage de mouvement réduit de l’appareil.',
  reduced: 'Mettre les animations en pause et privilégier les contrôles manuels.',
  full: 'Autoriser les animations, même si le système les réduit.',
};

export default function SettingsPage() {
  const theme = useLab((state) => state.theme);
  const motion = useLab((state) => state.motion);
  const grid = useLab((state) => state.grid);
  const setTheme = useLab((state) => state.setTheme);
  const setMotion = useLab((state) => state.setMotion);
  const setGrid = useLab((state) => state.setGrid);
  const resetPreferences = useLab((state) => state.resetPreferences);
  const reducedMotion = useReducedMotion();
  const [notice, setNotice] = useState<string | null>(null);

  const exportPreferences = () => {
    const document = JSON.stringify({ version: 1, theme, motion, grid }, null, 2);
    download(`${document}\n`, 'kinetix-preferences.json', 'application/json');
    setNotice('Préférences exportées en JSON.');
  };
  const reset = () => {
    resetPreferences();
    setNotice('Thème, mouvement et grille réinitialisés. Le modèle est conservé.');
  };

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <Badge tone="ok">Sauvegarde locale</Badge>
      <h1 className="mt-3 font-bold font-wide text-3xl">Réglages · préférences du laboratoire</h1>
      <p className="mt-2 max-w-3xl text-ink-muted">
        Centralisez l’apparence et le confort de lecture. Les choix sont enregistrés dans ce navigateur et
        appliqués aux schémas et aux animations.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="appearance-title" className="rounded-lg border border-line bg-surface p-5">
          <h2 id="appearance-title" className="font-semibold text-xl">
            Apparence
          </h2>
          <fieldset className="mt-5">
            <legend className="font-medium text-sm">Thème</legend>
            <div className="mt-3 space-y-3">
              {THEMES.map((id) => (
                <label
                  key={id}
                  className="flex cursor-pointer items-start gap-3 rounded-md border border-line p-3 hover:bg-elevated"
                >
                  <input
                    type="radio"
                    name="theme"
                    value={id}
                    checked={theme === id}
                    aria-label={`Thème ${THEME_LABELS[id]}`}
                    onChange={() => setTheme(id)}
                    className="mt-1 accent-accent"
                  />
                  <span>
                    <span className="block font-medium">{THEME_LABELS[id]}</span>
                    <span className="mt-1 block text-ink-muted text-sm">
                      {id === 'studio'
                        ? 'Interface sombre et grille technique.'
                        : 'Interface claire et contrastée.'}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-5 flex cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={grid}
              aria-label="Afficher la grille des schémas"
              onChange={(event) => setGrid(event.currentTarget.checked)}
              className="size-4 accent-accent"
            />
            Afficher la grille des schémas
          </label>
        </section>

        <section aria-labelledby="motion-title" className="rounded-lg border border-line bg-surface p-5">
          <h2 id="motion-title" className="font-semibold text-xl">
            Mouvement
          </h2>
          <fieldset className="mt-5">
            <legend className="font-medium text-sm">Animations et transitions</legend>
            <div className="mt-3 space-y-3">
              {MOTION_PREFERENCES.map((preference) => (
                <label
                  key={preference}
                  className="flex cursor-pointer items-start gap-3 rounded-md border border-line p-3 hover:bg-elevated"
                >
                  <input
                    type="radio"
                    name="motion"
                    value={preference}
                    checked={motion === preference}
                    aria-label={`Mouvement : ${MOTION_LABELS[preference]}`}
                    onChange={() => setMotion(preference)}
                    className="mt-1 accent-accent"
                  />
                  <span>
                    <span className="block font-medium">{MOTION_LABELS[preference]}</span>
                    <span className="mt-1 block text-ink-muted text-sm">
                      {MOTION_DESCRIPTIONS[preference]}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p role="status" className="mt-4 text-sm text-ink-muted">
            État effectif : {reducedMotion ? 'animations réduites' : 'animations autorisées'}.
          </p>
        </section>
      </div>

      <section aria-labelledby="storage-title" className="mt-6 rounded-lg border border-line bg-surface p-5">
        <h2 id="storage-title" className="font-semibold text-xl">
          Sauvegarde et restauration
        </h2>
        <p className="mt-2 text-ink-muted text-sm">
          Le thème, le mouvement et la grille sont conservés avec le modèle et les workflows. La
          réinitialisation ne supprime ni votre modèle CAO ni vos projets.
        </p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-ink-muted">Thème actif</dt>
            <dd className="mt-1 font-medium">{THEME_LABELS[theme]}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Mouvement choisi</dt>
            <dd className="mt-1 font-medium">{MOTION_LABELS[motion]}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Grille</dt>
            <dd className="mt-1 font-medium">{grid ? 'affichée' : 'masquée'}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="sm" onClick={exportPreferences}>
            Exporter les préférences
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            Réinitialiser les préférences
          </Button>
        </div>
        {notice && (
          <p role="status" className="mt-3 text-sm text-ok">
            {notice}
          </p>
        )}
      </section>
    </div>
  );
}
