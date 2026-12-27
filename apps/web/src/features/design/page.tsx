'use client';

import { Badge, Button } from '@kinetix/ui';
import {
  ArrowRight,
  Box,
  CircleDot,
  Gauge,
  Layers,
  MousePointerClick,
  Orbit,
  Palette,
  Play,
  RefreshCw,
  Sparkles,
  SquareStack,
  TriangleAlert,
  Waves,
  Zap,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@/navigation';
import {
  AnimatedNumber,
  AnimatedTabs,
  LoaderBars,
  LoaderDots,
  LoaderOrbit,
  ProgressBar,
  ProgressRing,
  Reveal,
  Skeleton,
  Tooltip,
  usePointerGlow,
  useToast,
} from '@/shared/motion';
import { MOTION_LABELS, MOTION_PREFERENCES, type MotionPreference } from '@/shared/preferences';
import { useLab } from '@/store/lab';

/* -------------------------------------------------------------------------- */
/*  Gabarits de section                                                       */
/* -------------------------------------------------------------------------- */

function Section({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Reveal as="section" className="border-line border-t py-10" delay={0} style={{}}>
      <div id={id} className="scroll-mt-24">
        <p className="font-mono text-accent-ink text-xs uppercase tracking-[0.18em]">{eyebrow}</p>
        <h2 className="mt-2 font-bold text-2xl tracking-tight">{title}</h2>
        <p className="mt-2 max-w-3xl text-ink-muted text-sm leading-relaxed">{description}</p>
        <div className="mt-6">{children}</div>
      </div>
    </Reveal>
  );
}

function Demo({
  name,
  className,
  hint,
  children,
  onCopy,
}: {
  name: string;
  className: string;
  hint?: string;
  children: ReactNode;
  onCopy: (value: string) => void;
}) {
  return (
    <div className="k-card k-card-lift flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-sm">{name}</p>
          <code className="text-ink-faint text-[0.7rem]">{className}</code>
        </div>
        <Button size="sm" variant="ghost" onClick={() => onCopy(className)} ripple={false}>
          Copier
        </Button>
      </div>
      <div className="grid min-h-24 place-items-center rounded-lg border border-line border-dashed bg-sunken/60 p-4">
        {children}
      </div>
      {hint && <p className="text-ink-muted text-xs leading-relaxed">{hint}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Démonstrations vivantes                                                   */
/* -------------------------------------------------------------------------- */

function ButtonLab({ onEvent }: { onEvent: (label: string) => void }) {
  const [clicks, setClicks] = useState(0);
  const [loading, setLoading] = useState<'idle' | 'run'>('idle');

  const runCalculation = useCallback(() => {
    setLoading('run');
    window.setTimeout(() => setLoading('idle'), 1800);
  }, []);

  return (
    <div className="grid gap-6">
      <div className="k-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Compteur d’interactions</p>
            <p className="text-ink-muted text-xs">
              Chaque clic déclenche une ondulation, une brillance et un compteur animé.
            </p>
          </div>
          <p className="font-bold text-3xl tracking-tight">
            <AnimatedNumber value={clicks} /> <span className="text-ink-faint text-sm">clics</span>
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => {
              setClicks((value) => value + 1);
              onEvent('Bouton primaire : ondulation + brillance');
            }}
          >
            <MousePointerClick size={16} aria-hidden="true" />
            Cliquer ici
            <ArrowRight size={16} className="k-icon-shift" aria-hidden="true" />
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setClicks((value) => value + 5);
              onEvent('Ajout de 5 : le compteur converge par ressort');
            }}
          >
            <Zap size={16} className="k-icon-lift" aria-hidden="true" />
            +5
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setClicks(0);
              onEvent('Compteur remis à zéro');
            }}
          >
            <RefreshCw size={16} className="k-icon-spin" aria-hidden="true" />
            Remettre à zéro
          </Button>
          <Button variant="danger" onClick={() => onEvent('Action destructive confirmée')}>
            <TriangleAlert size={16} aria-hidden="true" />
            Action critique
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="k-card p-4">
          <p className="mb-3 font-semibold text-sm">Variantes</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm">
              Primaire
            </Button>
            <Button variant="secondary" size="sm">
              Secondaire
            </Button>
            <Button variant="ghost" size="sm">
              Fantôme
            </Button>
            <Button variant="danger" size="sm">
              Danger
            </Button>
          </div>
        </div>
        <div className="k-card p-4">
          <p className="mb-3 font-semibold text-sm">Tailles</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="md">
              Standard
            </Button>
            <Button variant="secondary" size="sm">
              Compact
            </Button>
            <Button variant="secondary" size="icon" aria-label="Action icône">
              <Play size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div className="k-card p-4">
          <p className="mb-3 font-semibold text-sm">Chargement</p>
          <Button variant="primary" size="sm" loading={loading === 'run'} onClick={runCalculation}>
            {loading === 'run' ? 'Calcul en cours' : 'Lancer le calcul'}
          </Button>
        </div>
        <div className="k-card p-4">
          <p className="mb-3 font-semibold text-sm">Désactivé & info-bulle</p>
          <div className="flex items-center gap-2">
            <Button size="sm" disabled>
              Indisponible
            </Button>
            <Tooltip label="Le noyau local calcule sans clé d’API">
              <Button size="sm" variant="ghost" aria-label="Aide sur le calcul local">
                ?
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardLab({ onEvent }: { onEvent: (label: string) => void }) {
  const tilt = usePointerGlow({ tilt: true, maxTilt: 9 });
  const glow = usePointerGlow();
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div
        className="k-card k-card-tilt flex min-h-40 flex-col justify-between p-4"
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        style={tilt.style}
      >
        <Box size={20} className="text-accent-ink" aria-hidden="true" />
        <div>
          <p className="font-semibold">Carte inclinée 3D</p>
          <p className="text-ink-muted text-xs">
            Le plan suit le pointeur, léger halo radial, retour ressort au départ.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onEvent('Carte lumineuse activée')}
        className="k-card k-card-lift flex min-h-40 flex-col justify-between p-4 text-left"
        onPointerMove={glow.onPointerMove}
        onPointerLeave={glow.onPointerLeave}
        style={glow.style}
      >
        <Sparkles size={20} className="text-accent-ink" aria-hidden="true" />
        <div>
          <p className="font-semibold">Carte lumineuse</p>
          <p className="text-ink-muted text-xs">Élévation, halo et bordure accentuée au survol.</p>
        </div>
      </button>

      <div className="k-border-run">
        <div className="k-card flex min-h-40 flex-col justify-between rounded-[13px] p-4">
          <Orbit size={20} className="text-accent-ink" aria-hidden="true" />
          <div>
            <p className="font-semibold">Bordure animée</p>
            <p className="text-ink-muted text-xs">
              Dégradé conique en rotation continue, coupé si le mouvement est réduit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StateLab({ onEvent }: { onEvent: (label: string) => void }) {
  const [progress, setProgress] = useState(38);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((value) => (value >= 100 ? 12 : value + 7));
    }, 1600);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div className="k-card p-4">
        <p className="mb-3 font-semibold text-sm">Squelettes</p>
        <div className="space-y-2">
          <Skeleton width="60%" height={14} />
          <Skeleton width="100%" height={10} />
          <Skeleton width="82%" height={10} />
        </div>
      </div>
      <div className="k-card p-4">
        <p className="mb-3 font-semibold text-sm">Chargeurs</p>
        <div className="flex items-center gap-6">
          <LoaderDots label="Calcul en cours" />
          <LoaderBars label="Traitement" />
          <LoaderOrbit label="Initialisation" />
          <span className="k-animate-spin text-accent-ink">
            <RefreshCw size={18} aria-hidden="true" />
          </span>
        </div>
      </div>
      <div className="k-card p-4">
        <p className="mb-3 font-semibold text-sm">Progression</p>
        <ProgressBar value={progress} label="Progression animée" />
        <div className="mt-3">
          <ProgressBar label="Progression indéterminée" indeterminate />
        </div>
      </div>
      <div className="k-card flex items-center gap-4 p-4">
        <ProgressRing value={progress} label="Taux de complétion" />
        <div>
          <p className="font-semibold text-sm">Anneau de progression</p>
          <p className="text-ink-muted text-xs">
            <AnimatedNumber value={progress} unit="%" /> du rapport assemblé.
          </p>
        </div>
      </div>
      <div className="k-card p-4">
        <p className="mb-3 font-semibold text-sm">Champs</p>
        <input className="k-field w-full px-3 py-2 text-sm" placeholder="Saisir une valeur" />
        <label className="mt-3 flex items-center justify-between text-sm">
          Option de calcul
          <button
            type="button"
            role="switch"
            aria-checked={progress > 50}
            aria-label="Option de calcul"
            className="k-switch"
            onClick={() => onEvent('Interrupteur basculé')}
          >
            <span />
          </button>
        </label>
      </div>
      <div className="k-card p-4">
        <p className="mb-3 font-semibold text-sm">Chiffres animés</p>
        <p className="font-bold text-2xl">
          <AnimatedNumber value={progress * 128.4} decimals={1} unit="N·mm" />
        </p>
        <p className="text-ink-muted text-xs">Ressort amorti, valeur finale exacte.</p>
      </div>
    </div>
  );
}

function DecorLab() {
  const [count, setCount] = useState(0);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="relative h-56 overflow-hidden rounded-xl border border-line bg-sunken">
        <div className="k-aurora" aria-hidden="true" />
        <div className="k-grid-motion" aria-hidden="true" />
        <div className="k-scanline" aria-hidden="true" />
        <div className="relative grid h-full place-items-center p-6 text-center">
          <div>
            <p className="k-gradient-text font-bold text-xl">Aurore, grille et scan</p>
            <p className="mt-1 text-ink-muted text-xs">Décor animé, purement décoratif et non cliquable.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        <div className="k-card min-w-0 overflow-hidden p-4">
          <p className="mb-3 font-semibold text-sm">Bandeau défilant</p>
          <div className="k-marquee w-full text-ink-muted text-xs">
            <div className="k-marquee-track">
              {[0, 1].map((copy) => (
                <span key={copy} className="flex shrink-0 gap-8">
                  <span>Cinématique ISO 3952</span>
                  <span>CSG manifold-3d</span>
                  <span>Solveurs RK4</span>
                  <span>TP et rapports A4</span>
                  <span>Fusion local</span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="k-card flex items-center gap-6 p-4">
          <div className="relative grid size-24 place-items-center">
            <span className="k-orbit-dot" aria-hidden="true" style={{ ['--k-orbit-r' as string]: '44px' }} />
            <span className="k-loader-orbit" aria-hidden="true" style={{ width: 88, height: 88 }} />
          </div>
          <div>
            <p className="font-semibold text-sm">Orbites et blobs</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="k-blob size-10 bg-accent-fill/70" aria-hidden="true" />
              <span className="k-pulse-ring grid size-8 place-items-center rounded-full bg-accent-fill text-on-accent">
                <CircleDot size={14} aria-hidden="true" />
              </span>
              <Button size="sm" variant="ghost" onClick={() => setCount((value) => value + 1)}>
                <Waves size={16} aria-hidden="true" />
                Rejouer
              </Button>
            </div>
            <p key={count} className="k-animate-pop mt-2 text-ink-muted text-xs">
              Animation rejouée {count} fois.
            </p>
          </div>
        </div>
        <div className="k-card p-4">
          <p className="mb-3 font-semibold text-sm">Ligne de cote qui se dessine</p>
          <svg viewBox="0 0 260 60" className="h-16 w-full" role="img" aria-label="Cote animée">
            <line x1="20" y1="20" x2="240" y2="20" className="k-dash-draw stroke-accent" strokeWidth="1.5" />
            <line x1="20" y1="10" x2="20" y2="30" className="stroke-line-strong" strokeWidth="1.5" />
            <line x1="240" y1="10" x2="240" y2="30" className="stroke-line-strong" strokeWidth="1.5" />
            <text x="118" y="48" className="fill-ink-muted text-[11px]">
              120 mm
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}

function ToastLab({ onEvent }: { onEvent: (label: string) => void }) {
  const toast = useToast();
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Button
        variant="secondary"
        onClick={() => {
          toast.push({ title: 'Calcul terminé', description: 'RK4 : 1 200 pas, écart 3,2e-6.' });
          onEvent('Notification info affichée');
        }}
      >
        <Gauge size={16} aria-hidden="true" />
        Notification neutre
      </Button>
      <Button
        variant="secondary"
        onClick={() => {
          toast.push({ title: 'Rapport exporté', description: 'TP03 · A4 reproductible.', tone: 'success' });
          onEvent('Notification de succès affichée');
        }}
      >
        <Layers size={16} aria-hidden="true" />
        Notification de succès
      </Button>
      <Button
        variant="secondary"
        onClick={() => {
          toast.push({
            title: 'Solide non étanche',
            description: 'La soustraction produit une coque ouverte.',
            tone: 'danger',
            duration: 6000,
          });
          onEvent('Notification d’erreur affichée');
        }}
      >
        <TriangleAlert size={16} aria-hidden="true" />
        Notification d’erreur
      </Button>
    </div>
  );
}

function MotionPreferencePanel() {
  const motion = useLab((state) => state.motion);
  const setMotion = useLab((state) => state.setMotion);
  return (
    <div className="k-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-semibold">Préférence de mouvement</p>
          <p className="max-w-xl text-ink-muted text-xs leading-relaxed">
            Le réglage s’applique immédiatement à toute l’application (attribut{' '}
            <code className="text-ink">data-motion</code> sur <code>html</code>) et reste respecté au
            rechargement. La préférence système <code>prefers-reduced-motion</code> est toujours honorée en
            priorité.
          </p>
        </div>
        <Badge tone={motion === 'reduced' ? 'warn' : 'accent'}>{MOTION_LABELS[motion]}</Badge>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {MOTION_PREFERENCES.map((value: MotionPreference) => (
          <Button
            key={value}
            size="sm"
            variant={motion === value ? 'primary' : 'secondary'}
            onClick={() => setMotion(value)}
          >
            {MOTION_LABELS[value]}
          </Button>
        ))}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="k-card k-animate-float p-3 text-center text-xs">Flottement continu</div>
        <div className="k-card k-animate-bob p-3 text-center text-xs">Oscillation douce</div>
        <div className="k-card k-gradient-text p-3 text-center font-semibold text-xs">
          Texte dégradé animé
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const SECTIONS = [
  { id: 'boutons', label: 'Boutons', icon: <MousePointerClick size={14} aria-hidden="true" /> },
  { id: 'cartes', label: 'Cartes', icon: <SquareStack size={14} aria-hidden="true" /> },
  { id: 'etats', label: 'États', icon: <Gauge size={14} aria-hidden="true" /> },
  { id: 'decor', label: 'Décor', icon: <Palette size={14} aria-hidden="true" /> },
  { id: 'notifications', label: 'Notifications', icon: <Sparkles size={14} aria-hidden="true" /> },
] as const;

export default function DesignPage() {
  type SectionId = (typeof SECTIONS)[number]['id'];
  const [section, setSection] = useState<SectionId>('boutons');
  const toast = useToast();
  const [events, setEvents] = useState<string[]>([]);

  const onEvent = useCallback((label: string) => {
    setEvents((current) => [label, ...current].slice(0, 6));
  }, []);

  const onCopy = useCallback(
    (value: string) => {
      void navigator.clipboard
        ?.writeText(value)
        .then(() => toast.push({ title: 'Classe copiée', description: value, tone: 'success' }))
        .catch(() => toast.push({ title: 'Copie impossible', tone: 'danger' }));
    },
    [toast],
  );

  const panels = useMemo<Record<SectionId, ReactNode>>(
    () => ({
      boutons: <ButtonLab onEvent={onEvent} />,
      cartes: <CardLab onEvent={onEvent} />,
      etats: <StateLab onEvent={onEvent} />,
      decor: <DecorLab />,
      notifications: <ToastLab onEvent={onEvent} />,
    }),
    [onEvent],
  );

  return (
    <div className="relative isolate flex min-h-full flex-1 flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="k-aurora" aria-hidden="true" />
        <div className="k-grid-motion" aria-hidden="true" />
      </div>

      <header className="px-4 pt-10 pb-6 sm:px-8">
        <Badge tone="accent">Design & mouvement · vérifiable en direct</Badge>
        <h1 className="mt-3 max-w-4xl font-extrabold text-4xl tracking-tight sm:text-5xl">
          <span className="k-gradient-text">Chaque bouton, chaque animation</span>
          <br />
          <span className="text-ink">du laboratoire, sur une seule page.</span>
        </h1>
        <p className="mt-4 max-w-3xl text-ink-muted leading-relaxed">
          Cette page est la démonstration vivante de la couche de mouvement : boutons avec ondulation et
          brillance, cartes inclinées au pointeur, chargements, notifications empilées, compteurs à ressort et
          décors animés. Rien n’est une capture : tout s’exécute dans votre navigateur, et tout se coupe avec
          le réglage de mouvement.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            onClick={() =>
              toast.push({
                title: 'Tout fonctionne',
                description: 'Ondulation, brillance, ressort : actifs.',
                tone: 'success',
              })
            }
          >
            <Sparkles size={16} aria-hidden="true" />
            Tester une notification
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/opencad" className="inline-flex items-center gap-2">
              Voir le CSG réel
              <ArrowRight size={16} className="k-icon-shift" aria-hidden="true" />
            </Link>
          </Button>
          <span className="font-mono text-ink-faint text-xs">
            <span className="k-typewriter" style={{ ['--k-typing-width' as string]: '28ch' }}>
              prefers-reduced-motion respecté
            </span>
          </span>
        </div>
      </header>

      <div className="sticky top-14 z-10 border-line border-y bg-sunken/90 px-4 py-2 backdrop-blur sm:px-8">
        <AnimatedTabs
          items={SECTIONS}
          value={section}
          onChange={(id) => setSection(id)}
          label="Sections de la démonstration"
        />
      </div>

      <div className="px-4 pb-4 sm:px-8">
        <div key={section} className="k-animate-spring pt-6">
          {panels[section]}
        </div>

        <Section
          id="mouvement"
          eyebrow="Accessibilité"
          title="Le mouvement se règle, il ne s’impose pas"
          description="Trois modes sont disponibles dans les réglages : suivre le système, réduire, autoriser. Le réglage est persisté et pilote toutes les animations CSS comme les composants React."
        >
          <MotionPreferencePanel />
        </Section>

        <Section
          id="classes"
          eyebrow="Catalogue"
          title="Les primitives réutilisables"
          description="Chaque carte montre une classe réellement utilisée dans l’application. Le bouton Copier place le nom de classe dans le presse-papiers, avec une notification de confirmation."
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Demo name="Entrée ressort" className="k-animate-spring" onCopy={onCopy}>
              <span className="k-card px-4 py-3 text-sm">k-animate-spring</span>
            </Demo>
            <Demo name="Apparition douce" className="k-animate-fade-up" onCopy={onCopy}>
              <span className="k-card px-4 py-3 text-sm">k-animate-fade-up</span>
            </Demo>
            <Demo name="Échelle" className="k-animate-scale" onCopy={onCopy}>
              <span className="k-card px-4 py-3 text-sm">k-animate-scale</span>
            </Demo>
            <Demo name="Rebond" className="k-animate-bounce" onCopy={onCopy}>
              <span className="k-card px-4 py-3 text-sm">k-animate-bounce</span>
            </Demo>
            <Demo name="Ondulation" className="k-pulse-ring rounded-full" onCopy={onCopy}>
              <span className="grid size-12 place-items-center rounded-full bg-accent-fill text-on-accent">
                <MousePointerClick size={18} aria-hidden="true" />
              </span>
            </Demo>
            <Demo
              name="Squelette"
              className="k-skeleton"
              hint="Réservé aux zones de chargement."
              onCopy={onCopy}
            >
              <span className="k-skeleton block h-4 w-32" />
            </Demo>
            <Demo name="Liste décalée" className="k-stagger flex gap-2" onCopy={onCopy}>
              {[0, 1, 2, 3].map((value) => (
                <span key={value} className="k-card px-3 py-2 text-xs">
                  {value + 1}
                </span>
              ))}
            </Demo>
            <Demo name="Bandeau défilant" className="k-marquee" onCopy={onCopy}>
              <span className="k-marquee-track text-xs">
                <span>ISO 3952</span>
                <span>CSG</span>
                <span>RK4</span>
              </span>
            </Demo>
            <Demo name="Survol lumineux" className="k-hover-lift" onCopy={onCopy}>
              <span className="k-card px-4 py-3 text-sm">k-hover-lift</span>
            </Demo>
          </div>
        </Section>

        <Section
          id="journal"
          eyebrow="Journal"
          title="Les interactions de cette visite"
          description="Chaque interaction réelle est consignée ici : c’est la preuve que les gestionnaires d’événements sont branchés, pas seulement décorés."
        >
          <div className="k-card p-4">
            {events.length === 0 ? (
              <p className="text-ink-muted text-sm">
                Aucune interaction pour l’instant : cliquez sur un bouton ci-dessus.
              </p>
            ) : (
              <ol className="k-stagger space-y-1 text-sm">
                {events.map((event) => (
                  <li key={event} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    <span className="text-ink-muted">{event}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Section>
      </div>
    </div>
  );
}
