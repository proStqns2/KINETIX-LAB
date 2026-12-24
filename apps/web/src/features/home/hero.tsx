import { Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { MEDIA, mediaUrl } from '@/lib/media';
import { MobilityFigures } from '@/shared/mechanism/mobility';
import { PromptForm } from '@/shared/mechanism/prompt';
import { MechanismStage } from '@/shared/mechanism/stage';
import { useMobility, useModel } from '@/shared/mechanism/use-model';
import { Verdict } from '@/shared/mechanism/verdict';

const background = mediaUrl(MEDIA.homeBackground);

/** Le fond est décoratif : le voile garde le texte lisible, et la grille reste seule si l'image manque. */
function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="relative h-60 overflow-hidden dot-grid lg:absolute lg:inset-x-0 lg:top-0 lg:h-[56rem]"
    >
      {background && (
        <img
          src={background}
          alt=""
          width={1080}
          height={561}
          fetchPriority="high"
          className="size-full object-cover object-[50%_30%] lg:h-auto lg:w-[132%] lg:max-w-none lg:-translate-y-[9%]"
        />
      )}
      <div className="absolute inset-0 hidden bg-linear-to-r from-15% from-canvas via-50% via-canvas/70 to-75% to-transparent lg:block" />
      <div className="absolute inset-0 bg-linear-to-t from-5% from-canvas to-60% to-transparent" />
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative isolate">
      <Backdrop />
      <div className="relative mx-auto max-w-[90rem] px-4 pb-16 sm:px-6 lg:px-10 lg:pt-14">
        <div className="-mt-10 lg:mt-0">
          <h1 className="max-w-[52rem] font-extrabold font-wide text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.08] tracking-[-0.02em]">
            Décrivez un mécanisme, obtenez son schéma et ses calculs
          </h1>
          <p className="mt-5 max-w-[32rem] text-ink-muted text-lg">
            Une phrase en français suffit : KINETIX LAB trace le schéma cinématique et calcule la mobilité m
            et l'hyperstatisme h. Sans compte ni clé d'API.
          </p>
          <div className="mt-6 max-w-[36rem]">
            <PromptForm label="Votre mécanisme" allowAi={false} examples={3} />
          </div>
        </div>
        <Demo />
      </div>
    </section>
  );
}

function Demo() {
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
