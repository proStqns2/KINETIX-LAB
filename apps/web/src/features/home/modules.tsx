import { READY, SOON } from '@kinetix/lab-registry';
import { Badge } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';

export function Modules() {
  return (
    <section aria-labelledby="modules" className="border-line border-t">
      <div className="mx-auto grid max-w-[90rem] gap-x-16 gap-y-12 px-4 py-16 sm:px-6 lg:grid-cols-[3fr_2fr] lg:px-10">
        <div>
          <h2 id="modules" className="font-bold font-wide text-3xl">
            Disponible aujourd'hui
          </h2>
          <ul className="mt-6 divide-y divide-line border-line border-y">
            {READY.map((m) => (
              <li key={m.path}>
                <Link to={m.path} className="group flex items-center justify-between gap-6 py-5">
                  <span>
                    <span className="block font-semibold text-lg group-hover:text-accent-ink">{m.title}</span>
                    <span className="mt-0.5 block text-ink-muted">{m.summary}</span>
                  </span>
                  <ArrowRight
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-ink-faint group-hover:text-accent-ink"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-bold font-wide text-3xl">En préparation</h2>
          <ul className="mt-6">
            {SOON.map((m) => (
              <li key={m.path}>
                <Link
                  to={m.path}
                  className="flex min-h-10 items-center justify-between gap-4 text-ink-muted hover:text-ink"
                >
                  {m.title}
                  <Badge>bientôt</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
