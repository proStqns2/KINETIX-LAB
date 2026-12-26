import { lazy, Suspense } from 'react';
import { PromptForm } from '@/shared/mechanism/prompt';

const Demo = lazy(() => import('./demo'));

/** Le point d'entrée du laboratoire : une phrase, puis un résultat immédiatement vérifiable. */
export function Hero() {
  return (
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-inner">
        <div className="home-hero-copy">
          <p className="home-kicker">Laboratoire KINETIX · sciences & IA</p>
          <h1 id="home-title" className="home-title">
            L’ingénierie sciences, <em>augmentée par l’IA.</em>
          </h1>
          <p className="home-lead">
            Décrivez votre problème d’ingénierie. KINETIX LAB combine agents IA, modèles mécaniques et
            solveurs pour produire des schémas et des calculs vérifiables.
          </p>
          <div className="home-prompt">
            <PromptForm label="Votre mécanisme" examples={3} />
          </div>
          <nav className="home-hero-links" aria-label="Explorer le laboratoire">
            <a href="#ia">Essayer l’assistant IA</a>
            <a href="#parcours">Voir le parcours de calcul</a>
            <a href="#mecanismes">Choisir parmi 12 mécanismes</a>
            <a href="#modules">Explorer les ateliers</a>
          </nav>
        </div>
        <div className="home-hero-demo">
          <Suspense
            fallback={
              <div
                role="status"
                className="flex h-[30rem] items-center justify-center rounded-lg border border-line bg-surface text-ink-muted"
              >
                Chargement de l’atelier de démonstration…
              </div>
            }
          >
            <Demo />
          </Suspense>
        </div>
      </div>
      <div className="home-hero-stats">
        <div className="home-hero-stat">
          <strong>12</strong>
          <span>mécanismes prêts à explorer</span>
        </div>
        <div className="home-hero-stat">
          <strong>IA + local</strong>
          <span>agents et solveurs complémentaires</span>
        </div>
        <div className="home-hero-stat">
          <strong>SVG · PNG · TikZ</strong>
          <span>exports depuis le même modèle</span>
        </div>
      </div>
    </section>
  );
}
