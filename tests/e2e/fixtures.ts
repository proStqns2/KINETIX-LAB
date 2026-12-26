import { test as base, expect } from '@playwright/test';

/** Tout message d'erreur de la console, toute exception et toute violation de CSP font échouer le test. */
export const test = base.extend<{ quietConsole: undefined }>({
  quietConsole: [
    async ({ page }, use) => {
      const messages: string[] = [];
      // Les tests de l’atelier partent après l’intro ; le test dédié utilise `?intro=1`.
      await page.addInitScript(() => sessionStorage.setItem('kinetix-spark-intro-seen', 'seen'));
      page.on('console', (m) => {
        const message = m.text();
        // Chromium logiciel signale les captures WebGL ; ce n'est pas une erreur de l'application.
        const gpuNoise = /GL Driver Message .*GPU stall due to ReadPixels/.test(message);
        if (['error', 'warning'].includes(m.type()) && !gpuNoise) messages.push(message);
      });
      page.on('pageerror', (e) => messages.push(e.message));
      await use(undefined);
      expect(messages, 'console du navigateur').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
