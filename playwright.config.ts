import { defineConfig } from '@playwright/test';

const PORT = 4173;
const executablePath = process.env.CHROMIUM_PATH;

/** Les tests visent le build de production, servi avec les règles de routage et la CSP de Vercel. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    locale: 'fr-FR',
    trace: 'retain-on-failure',
    launchOptions: { ...(executablePath ? { executablePath } : {}), args: ['--no-sandbox'] },
  },
  ...(process.env.E2E_BASE_URL
    ? {}
    : {
        webServer: {
          command: 'node scripts/serve.mjs',
          url: `http://localhost:${PORT}/api/version`,
          reuseExistingServer: false,
          env: { PORT: String(PORT) },
        },
      }),
});
