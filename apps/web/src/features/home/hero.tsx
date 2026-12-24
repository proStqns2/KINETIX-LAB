import { lazy, Suspense } from 'react';
import { MEDIA, mediaUrl } from '@/lib/media';
import { PromptForm } from '@/shared/mechanism/prompt';

const Demo = lazy(() => import('./demo'));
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
        <Suspense
          fallback={
            <div
              role="status"
              className="mt-10 flex h-80 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted sm:h-[26rem]"
            >
              Chargement de la démonstration…
            </div>
          }
        >
          <Demo />
        </Suspense>
      </div>
    </section>
  );
}
