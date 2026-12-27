import { expect, test } from './fixtures';

const HEAVY_TIMEOUT = 30_000;

test('la CAO ajoute, renomme et exporte une pièce', async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(HEAVY_TIMEOUT);
  await page.goto('/cad-3d');
  await expect(page.locator('h1')).toHaveText('CAO 3D · Atelier de pièces', {
    timeout: HEAVY_TIMEOUT,
  });
  await page.getByRole('button', { name: 'Cube', exact: true }).click();
  await expect(page.getByText('Pièces (7)', { exact: true })).toBeVisible({
    timeout: HEAVY_TIMEOUT,
  });
  await page.getByLabel('Nom', { exact: true }).fill('Pièce E2E');
  await page.getByLabel('Nom', { exact: true }).press('Tab');
  await expect(page.getByText('Pièce E2E', { exact: true }).first()).toBeVisible({
    timeout: HEAVY_TIMEOUT,
  });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter JSON', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
});

test("l'IDE valide le JSON et permet de corriger une erreur", async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(HEAVY_TIMEOUT);
  await page.goto('/ide-3d');
  await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: HEAVY_TIMEOUT });
  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.getByText('6 pièces validées et affichées.')).toBeVisible({
    timeout: HEAVY_TIMEOUT,
  });
  await page.locator('.monaco-editor .view-lines').first().click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('{invalid');
  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.locator('section[aria-labelledby="code-title"]').getByRole('alert')).toContainText(
    'JSON',
    {
      timeout: HEAVY_TIMEOUT,
    },
  );
  await page.getByRole('button', { name: /Charger la démo/ }).click();
  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.getByText('6 pièces validées et affichées.')).toBeVisible({
    timeout: HEAVY_TIMEOUT,
  });
});

test('SimLab anime, exporte une course et lance Rapier', async ({ page }) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(HEAVY_TIMEOUT);
  await page.goto('/simlab');
  await expect(page.locator('h1')).toHaveText('SimLab · console de mécanique', {
    timeout: HEAVY_TIMEOUT,
  });
  await page.getByRole('button', { name: 'Lecture', exact: true }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByLabel('Mécanisme', { exact: true }).selectOption('bras-2r');
  await expect(
    page.getByText('Chaîne ouverte à deux pivots parallèles : deux mobilités indépendantes.', {
      exact: true,
    }),
  ).toBeVisible({ timeout: HEAVY_TIMEOUT });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter la course CSV', exact: true }).click();
  await downloadPromise;
  await page.getByRole('button', { name: 'Lancer la physique', exact: true }).click();
  await page.waitForFunction(() => {
    const match = document.body.textContent?.match(/t = (\d+\.\d+) s/);
    return match !== null && Number(match[1]) > 0;
  });
  await page.getByRole('button', { name: 'Pause', exact: true }).last().click();
});
