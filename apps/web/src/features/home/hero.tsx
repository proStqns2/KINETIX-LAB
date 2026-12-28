import { Button } from '@kinetix/ui';
import Image from '@/shared/image';
import { lazy, Suspense } from 'react';
import { Link } from '@/navigation';
import { PromptForm } from '@/shared/mechanism/prompt';

const Demo = lazy(() => import('./demo'));

/** Hero cinématique : le fond reste décoratif, les calculs et les parcours restent accessibles. */
export function Hero() {
  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <Image
          src="/media/fond-1.webp"
          alt=""
          aria-hidden="true"
          draggable={false}
          fill
          sizes="100vw"
          priority
          unoptimized
          className="home-hero-image absolute inset-0 h-full w-full object-cover object-center pointer-events-none select-none md:object-[62%_center]"
          style={{ filter: 'brightness(0.92) contrast(1.08)' }}
        />
        <div className="home-hero-scrim home-hero-scrim-left" aria-hidden="true" />
        <div className="home-hero-scrim home-hero-scrim-top" aria-hidden="true" />
        <div className="home-hero-scrim home-hero-scrim-bottom" aria-hidden="true" />
        <div className="home-hero-scrim home-hero-scrim-mobile" aria-hidden="true" />

        <div className="home-hero-inner">
          <div className="home-hero-copy relative z-10 max-w-2xl">
            <p className="home-kicker">Laboratoires virtuels · Sciences de l’Ingénieur</p>
            <h1 id="home-title" className="home-title">
              Du modèle théorique <em>à la validation.</em>
            </h1>
            <p className="home-lead">
              Mécanique, automatique, électricité, MBSE, CAO et travaux pratiques : décrivez, calculez et
              vérifiez chaque résultat dans un laboratoire cohérent.
            </p>
            <div className="home-prompt">
              <PromptForm label="Votre mécanisme" examples={3} />
            </div>
            <div className="home-hero-actions">
              <Button asChild variant="primary" className="home-hero-primary">
                <Link to="/workbench">
                  Ouvrir Work &amp; Build
                  <span aria-hidden="true">→</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" className="home-hero-ghost">
                <Link to="/tp">TP &amp; Rapports</Link>
              </Button>
            </div>
            <nav className="home-hero-links" aria-label="Explorer le laboratoire">
              <a href="#mecanismes">12 mécanismes à explorer</a>
              <a href="#parcours">Voir le parcours de calcul</a>
            </nav>
          </div>
        </div>

        <div className="home-hero-stats">
          <div className="home-hero-stat">
            <strong>12</strong>
            <span>mécanismes calculables localement</span>
          </div>
          <div className="home-hero-stat">
            <strong>6 disciplines</strong>
            <span>du schéma théorique au compte rendu</span>
          </div>
          <div className="home-hero-stat">
            <strong>SVG · PNG · TikZ</strong>
            <span>exports depuis le même modèle</span>
          </div>
        </div>
      </section>

      <section className="home-hero-lab" aria-label="Atelier de démonstration">
        <div className="home-section-inner home-hero-lab-inner">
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
      </section>
    </>
  );
}
