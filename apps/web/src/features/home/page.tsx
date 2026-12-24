import { Hero } from './hero';
import { HowItWorks } from './how-it-works';
import { Modules } from './modules';
import { Profile } from './profile';

export function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Modules />
      <Profile />
    </>
  );
}
