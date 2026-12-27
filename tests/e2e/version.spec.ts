import { expect, test } from './fixtures';

/**
 * Contrat de version : le SHA affiché dans le pied de page doit être exactement celui
 * renvoyé par `/api/version`. C'est la preuve « le code en ligne est bien ce commit ».
 */
test('le SHA du pied de page correspond à /api/version', async ({ page, request }) => {
  const response = await request.get('/api/version');
  expect(response.ok()).toBe(true);
  expect(response.headers()['cache-control'] ?? '').toContain('no-store');

  const info = (await response.json()) as {
    sha: string;
    shortSha: string;
    branch: string | null;
    builtAt: string;
    environment: string;
  };
  expect(info.sha).toMatch(/^([0-9a-f]{7,40}|inconnu|dev)$/);
  expect(info.shortSha.length).toBeGreaterThan(0);
  expect(Number.isNaN(Date.parse(info.builtAt))).toBe(false);
  expect(['production', 'preview', 'development', 'local', 'test']).toContain(info.environment);

  await page.goto('/');
  const badge = page.getByRole('link', { name: /build\s/i });
  await expect(badge).toBeVisible();
  await expect(badge).toContainText(info.shortSha);
  await expect(badge).toHaveAttribute('title', `Commit ${info.sha}`);
});

test('la page de statut affiche la même version que l’API', async ({ page, request }) => {
  const info = (await (await request.get('/api/version')).json()) as { sha: string; shortSha: string };
  await page.goto('/status');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await expect(page.getByText(info.shortSha, { exact: false }).first()).toBeVisible();
});

test('la santé de l’API répond sans divulguer de secret', async ({ request }) => {
  const health = await request.get('/api/health');
  expect(health.ok()).toBe(true);
  const body = await health.text();
  expect(body).toContain('"status":"ok"');
  expect(body).not.toMatch(/AIza[0-9A-Za-z_-]{10,}|sk-[0-9A-Za-z]{10,}/);
});
