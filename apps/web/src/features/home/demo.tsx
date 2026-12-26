import { Badge, Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Play } from 'lucide-react';
import { MobilityFigures } from '@/shared/mechanism/mobility';
import { MechanismStage } from '@/shared/mechanism/stage';
import { useMobility, useModel } from '@/shared/mechanism/use-model';
import { Verdict } from '@/shared/mechanism/verdict';

/** Démonstration réelle, isolée du premier rendu du titre et du formulaire. */
export default function Demo() {
  const { def, params } = useModel();
  const mobility = useMobility(def, params, def.space);
  return (
    <div className="overflow-hidden rounded-lg border border-line-strong bg-surface shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-line border-b bg-sunken px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-block size-2 rounded-full bg-ok" aria-hidden="true" />
          <span className="font-mono text-ink-muted text-xs uppercase tracking-[0.12em]">
            Atelier en direct
          </span>
        </div>
        <Badge tone="accent">{def.space === 'plan' ? 'Mécanisme plan' : 'Mécanisme spatial'}</Badge>
      </div>
      <div className="grid xl:grid-cols-[minmax(0,1fr)_16rem]">
        <MechanismStage
          key={def.id}
          def={def}
          params={params}
          className="h-[20rem] sm:h-[25rem] xl:h-[24rem]"
        />
        <div className="flex min-w-0 flex-col border-line border-t xl:border-t-0 xl:border-l">
          <div className="px-4 pt-4 pb-3">
            <div className="flex items-center gap-2 text-ink-muted text-xs">
              <Play size={13} aria-hidden="true" />
              {def.params.length} paramètres · animation locale
            </div>
            <h2 className="mt-2 font-semibold text-lg">{def.name}</h2>
            <p className="mt-1 text-ink-muted text-sm">{def.summary}</p>
          </div>
          {mobility && (
            <div className="border-line border-y">
              <MobilityFigures result={mobility} />
            </div>
          )}
          <div className="px-4 py-3">
            <Verdict />
          </div>
          <Button asChild className="m-4 mt-auto">
            <Link to="/spark">
              Ouvrir dans SI-Spark
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
