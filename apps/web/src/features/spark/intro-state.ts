const INTRO_KEY = 'kinetix-spark-intro-seen';

/** La première visite ouvre l'intro ; `?intro=1` permet de la rejouer sans effacer la préférence. */
export function shouldShowIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).get('intro') === '1') return true;
  return localStorage.getItem(INTRO_KEY) !== 'seen' && sessionStorage.getItem(INTRO_KEY) !== 'seen';
}

export function markIntroSeen(): void {
  localStorage.setItem(INTRO_KEY, 'seen');
}
