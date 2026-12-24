import { Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { MobilityFigures } from '@/shared/mechanism/mobility';
import { MechanismStage } from '@/shared/mechanism/stage';
import { useMobility, useModel } from '@/shared/mechanism/use-model';
import { Verdict } from '@/shared/mechanism/verdict';

/** Démonstration réelle, isolée du premier rendu du titre et du formulaire. */
export default function Demo() {
  const { def, params } = useModel();
  const mobility = useMobility(def, params, def.space);
  return (
    <div className="mt-10 grid overflow-hidden rounded-lg border border-line bg-surface shadow-2xl lg:grid-cols-[minmax(0,1fr)_22rem]">
      <MechanismStage key={def.id} def={def} params={params} className="h-[19rem] sm:h-[26rem]" />
      <div className="flex flex-col border-line border-t lg:border-t-0 lg:border-l">
        <div className="px-4 pt-4 pb-3">
          <h2 className="font-semibold text-lg">{def.name}</h2>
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
            Modifier et exporter dans SI-Spark
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
