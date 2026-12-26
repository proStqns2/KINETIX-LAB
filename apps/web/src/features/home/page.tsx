import { lazy, Suspense } from 'react';
import './home.css';
import { Hero } from './hero';

const AiLab = lazy(() => import('./ai-lab'));
const HowItWorks = lazy(() => import('./how-it-works').then((module) => ({ default: module.HowItWorks })));
const MechanismGallery = lazy(() => import('./mechanism-gallery'));
const Modules = lazy(() => import('./modules').then((module) => ({ default: module.Modules })));
const Profile = lazy(() => import('./profile').then((module) => ({ default: module.Profile })));

export function HomePage() {
  return (
    <>
      <Hero />
      <Suspense fallback={<SectionFallback />}>
        <AiLab />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <HowItWorks />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <MechanismGallery />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <Modules />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <Profile />
      </Suspense>
    </>
  );
}

function SectionFallback() {
  return (
    <div role="status" className="border-line border-t p-4 text-ink-muted text-sm">
      Chargement des sections…
    </div>
  );
}
