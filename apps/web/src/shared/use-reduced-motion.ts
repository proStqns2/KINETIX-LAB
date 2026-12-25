import { useEffect, useState } from 'react';
import { useLab } from '@/store/lab';

const QUERY = '(prefers-reduced-motion: reduce)';

/** Combine la préférence système et le réglage utilisateur, sans bibliothèque d’animation. */
export function useReducedMotion(): boolean {
  const preference = useLab((state) => state.motion);
  const [systemReduced, setSystemReduced] = useState(() =>
    typeof matchMedia === 'undefined' ? false : matchMedia(QUERY).matches,
  );
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const query = matchMedia(QUERY);
    const update = () => setSystemReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return preference === 'reduced' || (preference === 'system' && systemReduced);
}
