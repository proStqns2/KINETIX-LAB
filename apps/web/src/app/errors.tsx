import { Button } from '@kinetix/ui';
import { Link } from '@/navigation';

interface ErrorComponentProps {
  error: unknown;
  reset: () => void;
}

export function NotFound() {
  return (
    <section className="m-auto max-w-lg px-6 py-20">
      <h1 className="font-bold font-wide text-3xl">Cette page n'existe pas</h1>
      <p className="mt-3 text-ink-muted">Vérifiez l'adresse, ou reprenez depuis l'accueil.</p>
      <Button asChild variant="primary" className="mt-6">
        <Link to="/">Revenir à l'accueil</Link>
      </Button>
    </section>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  return (
    <section role="alert" className="m-auto max-w-lg px-6 py-20">
      <h1 className="font-bold font-wide text-3xl">Cette page a rencontré une erreur</h1>
      <p className="mt-3 font-mono text-danger text-sm">
        {error instanceof Error ? error.message : String(error)}
      </p>
      <Button variant="primary" className="mt-6" onClick={reset}>
        Réessayer
      </Button>
    </section>
  );
}
