import { Button, Dialog } from '@kinetix/ui';
import { ArrowRight } from 'lucide-react';
import { SparkLogo } from '@/app/brand-mark';
import { MEDIA, mediaUrl } from '@/lib/media';

const background = mediaUrl(MEDIA.sparkIntro);

interface IntroProps {
  open: boolean;
  onClose: () => void;
}

export default function SparkIntro({ open, onClose }: IntroProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="KINETIX LAB"
      description="Introduction à SI-Spark"
      layout="fullscreen"
      backgroundImage={background ?? undefined}
    >
      <div className="relative isolate flex min-h-full flex-1 flex-col items-center justify-center overflow-hidden px-6 py-10 text-center">
        {background && (
          <>
            <div aria-hidden="true" className="absolute inset-0 bg-canvas/45" />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-r from-canvas/95 via-canvas/70 to-canvas/25"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-canvas/90 via-transparent to-canvas/35"
            />
          </>
        )}
        <div className="relative z-10 flex flex-col items-center">
          <SparkLogo className="size-24 rounded-2xl p-2 shadow-lg" />
          <p className="mt-5 font-bold font-wide tracking-tight text-ink-muted">KINETIX LAB</p>
          <h2 className="mt-3 max-w-3xl font-extrabold font-wide text-[clamp(2rem,5vw,4rem)] leading-tight">
            SI-Spark, du dessin au calcul.
          </h2>
          <p className="mt-5 max-w-2xl text-ink-muted text-lg">
            Classes d’équivalence, graphe des liaisons, schéma cinématique et mobilité : décrivez un
            mécanisme, puis relisez chaque résultat.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={onClose}>
              Entrer dans SI-Spark
              <ArrowRight size={18} aria-hidden="true" />
            </Button>
          </div>
          <p className="mt-5 text-ink-muted text-sm">
            Le moteur local fonctionne sans clé. L’IA reste une option contrôlée par le serveur.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
