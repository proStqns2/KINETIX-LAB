import { MODULES } from '@kinetix/lab-registry';
import { Badge, Button } from '@kinetix/ui';
import { Link, useRouterState } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { DEFAULT_SOON_AVAILABLE, SOON_CONTENT, SOON_FALLBACK, type SoonAvailable } from './content';

/** Feuille de route d'un module annoncé, avec un lien vers du réel disponible. */
export default function SoonPage() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const module = MODULES.find((m) => m.path === path);
  if (!module) return null;
  const content = SOON_CONTENT[path] ?? SOON_FALLBACK;
  const meanwhile = module.meanwhile;
  const available: SoonAvailable = meanwhile
    ? {
        ...meanwhile,
        label: `Ouvrir ${MODULES.find((m) => m.path === meanwhile.path)?.title ?? 'le module disponible'}`,
      }
    : (content.available ?? DEFAULT_SOON_AVAILABLE);

  return (
    <section aria-labelledby="soon-title" className="flex-1 px-4 py-12 dot-grid sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[64rem]">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="warn">bientôt</Badge>
          <span className="text-ink-muted text-sm">Jalon {module.milestone}</span>
        </div>
        <h1 id="soon-title" className="mt-4 font-bold font-wide text-4xl">
          {module.title}
        </h1>
        <p className="mt-3 max-w-[48rem] text-ink-muted text-lg">{module.summary}</p>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="soon-roadmap"
            className="rounded-lg border border-line bg-surface p-5 sm:p-6"
          >
            <h2 id="soon-roadmap" className="font-semibold text-xl">
              Objectifs du module
            </h2>
            <ul className="mt-5 space-y-4">
              {content.features.map((feature, index) => (
                <li key={feature} className="flex gap-3">
                  <span aria-hidden="true" className="font-mono text-accent-ink tnum">
                    {index + 1}.
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </section>

          <aside
            aria-labelledby="soon-available"
            className="flex flex-col rounded-lg border border-line bg-surface p-5 sm:p-6"
          >
            <h2 id="soon-available" className="font-semibold text-xl">
              Disponible dès maintenant
            </h2>
            <p className="mt-3 flex-1 text-ink-muted">{available.text}</p>
            <Button asChild variant="primary" className="mt-6 self-start">
              <Link to={available.path}>
                {available.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Button>
          </aside>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-[42rem] text-ink-muted text-sm">
            Cette page présente une feuille de route ; elle n’exécute pas le module à venir.
          </p>
          <Button asChild variant="ghost">
            <Link to="/">Retour à l’accueil</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
