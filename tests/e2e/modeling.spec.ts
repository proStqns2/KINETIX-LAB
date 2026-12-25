import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';

test('le pont SI-Spark et les paramètres du laboratoire restent synchronisés', async ({ page }) => {
  await page.goto('/sysml?m=bielle-manivelle&r=46&l=180&e=0');
  await expect(page.getByRole('heading', { name: 'Laboratoire SysML & UML' })).toBeVisible();
  await expect(page.getByLabel('Exercice actif')).toHaveValue('tp-01-exigences');
  await expect.poll(() => page.url()).toContain('exercise=tp-01-exigences');

  await page.getByText('Paramètres du mécanisme', { exact: true }).click();
  await page.getByLabel(/r · Rayon de manivelle/).fill('50');
  await page.getByRole('button', { name: 'Appliquer les paramètres' }).click();
  await expect.poll(() => page.url()).toContain('r=50');
  await page.getByRole('button', { name: 'Mesures', exact: true }).click();
  await expect(page.getByText('C = 2r', { exact: true })).toBeVisible();
  await expect(page.getByText('100 mm', { exact: true }).first()).toBeVisible();

  await page.getByRole('link', { name: 'Ouvrir dans SI-Spark' }).click();
  await expect(page).toHaveURL(/\/spark\?.*m=bielle-manivelle/);
  await expect(page).toHaveURL(/\/spark\?.*r=50/);
  await page.goto('/sysml?m=bielle-manivelle&r=50&l=180&e=0');
  await expect(page.getByLabel(/r · Rayon de manivelle/)).toHaveValue('50');
});

test('le canevas relie les nœuds et les exports sont relus', async ({ page }) => {
  await page.goto('/sysml?m=bielle-manivelle&r=46&l=180&e=0');
  await page.getByRole('button', { name: 'Exigence', exact: true }).click();
  await page.getByRole('button', { name: 'Bloc', exact: true }).click();
  await expect(page.getByText('2 nœud(s) · 0 arête(s)')).toBeVisible();

  const source = await page.locator('[data-node-kind="requirement"] [aria-label^="Sortie de"]').boundingBox();
  const target = await page.locator('[data-node-kind="block"] [aria-label^="Entrée de"]').boundingBox();
  if (!source || !target) throw new Error('Ports du canevas introuvables');
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByText('2 nœud(s) · 1 arête(s)')).toBeVisible();
  await page.getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(page.getByText('2/2 objectifs validés · 100 %')).toBeVisible();

  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'JSON canonique' }).click();
  const json = await jsonDownload;
  const jsonPath = await json.path();
  if (!jsonPath) throw new Error('Téléchargement JSON absent');
  const canonical = JSON.parse(await readFile(jsonPath, 'utf8')) as { nodes: unknown[]; edges: unknown[] };
  expect(canonical.nodes).toHaveLength(2);
  expect(canonical.edges).toHaveLength(1);

  const svgDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'SVG assaini' }).click();
  const svg = await svgDownload;
  const svgPath = await svg.path();
  if (!svgPath) throw new Error('Téléchargement SVG absent');
  const content = await readFile(svgPath, 'utf8');
  expect(content).toContain('<svg');
  expect(content).not.toMatch(/script|foreignObject/i);
});

test('les sept vues filtrent l’affichage sans effacer le projet', async ({ page }) => {
  await page.goto('/sysml');
  const view = page.locator('#diagram-view');
  await expect(view.locator('option')).toHaveCount(8);
  await page.getByRole('button', { name: 'Exigence', exact: true }).click();
  await page.getByRole('button', { name: 'Bloc', exact: true }).click();
  await view.selectOption('bdd');
  await expect(page.locator('[data-node-kind="requirement"]')).toHaveCount(0);
  await expect(page.locator('[data-node-kind="block"]')).toHaveCount(1);

  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'JSON canonique' }).click();
  const file = await downloading;
  const path = await file.path();
  if (!path) throw new Error('Export JSON absent');
  const project = JSON.parse(await readFile(path, 'utf8')) as { nodes: unknown[] };
  expect(project.nodes).toHaveLength(2);

  await view.selectOption('exigences');
  await expect(page.locator('[data-node-kind="requirement"]')).toHaveCount(1);
});

test('le laboratoire distingue les fonctions non disponibles', async ({ page }) => {
  await page.goto('/sysml');
  await expect(page.getByRole('button', { name: 'Assistance IA indisponible' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'SysML v2', exact: true })).toBeDisabled();
  await expect(page.getByText('bientôt', { exact: true }).first()).toBeVisible();
  await page.getByLabel('Exercice actif').selectOption('');
  await page.getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(page.locator('p[aria-live="polite"]')).toHaveText('Aucun objectif actif');
});
