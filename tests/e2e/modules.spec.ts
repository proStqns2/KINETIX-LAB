import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const WAIT = { timeout: 30_000 } as const;

function prepare(page: Page) {
  test.setTimeout(120_000);
  page.setDefaultTimeout(30_000);
  page.setDefaultNavigationTimeout(60_000);
}

test('Cinématique parcourt les sept étapes jusqu’aux exports', async ({ page }) => {
  prepare(page);
  await page.goto('/cinematique');
  await expect(page.locator('h1')).toHaveText('Cinématique · étude guidée', WAIT);
  for (let index = 0; index < 6; index += 1) {
    await page.getByRole('button', { name: 'Étape suivante', exact: true }).click();
  }
  await expect(page.locator('#study-step-title')).toHaveText('Vérifier et partager', WAIT);
  await expect(page.getByText('Étape 7 sur 7', { exact: true })).toBeVisible(WAIT);
  await expect(page.getByRole('link', { name: /Ouvrir les exports/ })).toBeVisible(WAIT);
});

test('Liaisons filtre les contacts et affiche leur torseur', async ({ page }) => {
  prepare(page);
  await page.goto('/liaisons');
  await expect(page.locator('h1')).toHaveText('Liaisons · lexique du mouvement', WAIT);
  await page.getByLabel('Rechercher une liaison', { exact: true }).fill('glissière');
  await expect(page.getByRole('button', { name: 'Détail de la liaison C', exact: true })).toBeVisible(WAIT);
  await expect(page.getByRole('button', { name: 'Détail de la liaison O', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Détail de la liaison C', exact: true }).click();
  await expect(page.locator('#joint-detail-title')).toHaveText('Liaison C', WAIT);
  await expect(page.getByText('Torseur cinématique', { exact: true })).toBeVisible(WAIT);
  await page.getByLabel('Rechercher une liaison', { exact: true }).fill('introuvable');
  await expect(
    page.getByText('Aucune liaison ne correspond à cette recherche.', { exact: true }),
  ).toBeVisible(WAIT);
});

test('le catalogue distingue les 11 contacts élémentaires et les 9 usages', async ({ page }) => {
  await page.goto('/liaisons');
  const catalog = page.locator('section[aria-labelledby="catalog-title"]');
  await expect(catalog).toBeVisible();
  await expect(catalog.locator('li')).toHaveCount(20);
  await expect(catalog.locator('li').getByText('ISO 3952', { exact: true })).toHaveCount(11);
  await expect(catalog.locator('li').getByText('Transmission', { exact: true })).toHaveCount(9);
  await expect(catalog).toContainText('11 contacts élémentaires et 9 usages de transmission');
  await expect(catalog).toContainText('Usage de transmission');
  await catalog.getByLabel('Famille').selectOption('transmission');
  await expect(catalog.locator('li')).toHaveCount(9);
});

test('Exports télécharge les cinq formats et le JSON CAO', async ({ page }) => {
  prepare(page);
  await page.goto('/exports');
  await expect(page.locator('h1')).toHaveText('Exports · centre de fichiers', WAIT);
  for (const [format, extension] of [
    ['SVG', /\.svg$/],
    ['PNG', /\.png$/],
    ['TikZ', /\.tex$/],
    ['CSV', /\.csv$/],
    ['JSON', /\.json$/],
  ] as const) {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: format, exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(extension);
  }
  await page.getByRole('button', { name: 'CAO 3D', exact: true }).click();
  await expect(page.locator('#cad-export-title')).toBeVisible(WAIT);
  const cadDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter JSON CAO', exact: true }).click();
  expect((await cadDownload).suggestedFilename()).toMatch(/\.json$/);
});

test('Réglages persiste les préférences et les réinitialise sans effacer le modèle', async ({ page }) => {
  prepare(page);
  await page.goto('/settings');
  await expect(page.locator('h1')).toHaveText('Réglages · préférences du laboratoire', WAIT);
  await page.getByLabel('Thème Cathédrale', { exact: true }).check();
  await page.getByLabel('Mouvement : Réduire les animations', { exact: true }).check();
  await page.getByLabel('Afficher la grille des schémas', { exact: true }).uncheck();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cathedrale', WAIT);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter les préférences', exact: true }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('kinetix-preferences.json');
  await page.reload();
  await expect(page.getByLabel('Thème Cathédrale', { exact: true })).toBeChecked(WAIT);
  await expect(page.getByLabel('Mouvement : Réduire les animations', { exact: true })).toBeChecked(WAIT);
  await expect(page.getByLabel('Afficher la grille des schémas', { exact: true })).not.toBeChecked(WAIT);
  await page.getByRole('button', { name: 'Réinitialiser les préférences', exact: true }).click();
  await expect(page.getByLabel('Thème Studio Grid', { exact: true })).toBeChecked(WAIT);
  await expect(page.getByLabel('Afficher la grille des schémas', { exact: true })).toBeChecked(WAIT);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'studio', WAIT);
});
