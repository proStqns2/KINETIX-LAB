import { test as base, expect } from '@playwright/test';

interface BrowserMessage {
  text: string;
  url: string;
}

/** Tout message d'erreur de la console, toute exception et toute violation de CSP font échouer le test. */
export const test = base.extend<{ quietConsole: undefined; expectedHttpErrors: string[] }>({
  expectedHttpErrors: [[], { option: true }],
  quietConsole: [
    async ({ page, expectedHttpErrors }, use) => {
      const messages: BrowserMessage[] = [];
      // Les tests de l’atelier partent après l’intro ; le test dédié utilise `?intro=1`.
      await page.addInitScript(() => sessionStorage.setItem('kinetix-spark-intro-seen', 'seen'));
      page.on('console', (m) => {
        const message = m.text();
        // Chromium logiciel signale les captures WebGL ; ce n'est pas une erreur de l'application.
        const gpuNoise = /GL Driver Message .*GPU stall due to ReadPixels/.test(message);
        if (['error', 'warning'].includes(m.type()) && !gpuNoise) {
          messages.push({ text: message, url: m.location().url });
        }
      });
      page.on('pageerror', (e) => messages.push({ text: e.message, url: '' }));
      await use(undefined);
      const unexpected = messages
        .filter(({ text, url }) => {
          let pathname = '';
          try {
            pathname = new URL(url).pathname;
          } catch {
            // Les exceptions sans URL ne peuvent pas correspondre à une réponse HTTP attendue.
          }
          const expectedDocument404 =
            expectedHttpErrors.includes(pathname) &&
            /Failed to load resource: the server responded with a status of 404/.test(text);
          return !expectedDocument404;
        })
        .map(({ text }) => text);
      expect(unexpected, 'console du navigateur').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
