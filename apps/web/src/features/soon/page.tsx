import { MODULES } from '@kinetix/lab-registry';
import { Badge, Button } from '@kinetix/ui';
import { Link, useRouterState } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';

/** Page d'un module annoncé : ce qui est prévu, et ce qui marche déjà en attendant. */
export default function SoonPage() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const module = MODULES.find((m) => m.path === path);
  if (!module) return null;
  const { title, summary, milestone, meanwhile } = module;
  return (
    <section className="flex flex-1 flex-col justify-center px-4 py-20 dot-grid sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-[42rem]">
        <Badge tone="warn">bientôt</Badge>
        <h1 className="mt-4 font-bold font-wide text-4xl">{title}</h1>
        <p className="mt-3 text-ink-muted text-lg">{summary}</p>
        <p className="mt-6">Ce module n'est pas encore construit. Il est prévu au jalon {milestone}.</p>
        {meanwhile && <p className="mt-2">{meanwhile.text}</p>}
        <Button asChild variant="primary" className="mt-6">
          <Link to={meanwhile?.path ?? '/'}>
            {meanwhile
              ? `Ouvrir ${MODULES.find((m) => m.path === meanwhile.path)?.title}`
              : "Revenir à l'accueil"}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
