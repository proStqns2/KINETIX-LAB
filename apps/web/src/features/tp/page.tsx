import { useSearch } from '@tanstack/react-router';
import { TpWorkbench } from '@/shared/tp/tp-workbench';

export default function TpPage() {
  const search = useSearch({ from: '/tp' });
  return (
    <div className="flex flex-col">
      <header className="border-line border-b px-4 py-5 sm:px-6">
        <p className="font-semibold text-accent-ink text-sm">Travaux pratiques · validation expérimentale</p>
        <h1 className="mt-3 font-bold font-wide text-3xl">Cahier de Labo · TP et rapports</h1>
        <p className="mt-2 max-w-3xl text-ink-muted">
          Quatre travaux pratiques reliés aux laboratoires. Vous saisissez vos mesures, calculez l’erreur
          relative et exportez un compte rendu A4 reproductible.
        </p>
      </header>
      <TpWorkbench key={search.tp ?? 'tp01'} initialId={search.tp} />
    </div>
  );
}
