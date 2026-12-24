import { test as base, expect } from '@playwright/test';

/** Tout message d'erreur de la console, toute exception et toute violation de CSP font échouer le test. */
export const test = base.extend<{ quietConsole: undefined }>({
  quietConsole: [
    async ({ page }, use) => {
      const messages: string[] = [];
      page.on('console', (m) => {
        if (['error', 'warning'].includes(m.type())) messages.push(m.text());
      });
      page.on('pageerror', (e) => messages.push(e.message));
      await use(undefined);
      expect(messages, 'console du navigateur').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
