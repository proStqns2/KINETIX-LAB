import { readFile } from 'node:fs/promises';
import type { Download, Page } from '@playwright/test';
import { expect, test } from './fixtures';

const EXAMPLE = 'Bielle-manivelle, manivelle 45 mm et bielle 140 mm';
const saved = async (page: Page, button: string): Promise<{ file: Download; bytes: Buffer }> => {
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: button, exact: true }).click();
  const file = await waiting;
  return { file, bytes: await readFile(await file.path()) };
};

test("depuis l'accueil, une phrase trace le schéma sans appeler l'IA", async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => r.url().includes('/api/ai/spark') && calls.push(r.url()));
  await page.goto('/');
  await page.getByLabel('Votre mécanisme').fill('Joint de cardan entre deux arbres');
  await page.getByRole('button', { name: 'Tracer' }).click();
  await expect(page.getByRole('heading', { name: /cardan/i })).toBeVisible();
  expect(calls).toEqual([]);
});

test('les dimensions de la phrase arrivent dans les réglages et dans l’adresse', async ({ page }) => {
  await page.goto('/spark');
  const assistant = page.getByRole('region', { name: 'Assistant de génération' });
  await expect(assistant).toBeVisible();
  await page.getByRole('button', { name: EXAMPLE }).click();
  await expect(assistant.locator('p').filter({ hasText: 'Dernier énoncé' })).toContainText(EXAMPLE);
  await expect(page).toHaveURL(/m=bielle-manivelle.*r=45.*l=140/);
  await page.reload();
  await expect(page).toHaveURL(/r=45.*l=140/);
});

test('l’hypothèse de calcul reste dans l’adresse et dans le lien partagé', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/spark?m=bielle-manivelle&r=45&l=140');
  await page.getByText("Dans l'espace", { exact: true }).click();
  await expect(page).toHaveURL(/space=spatial/);
  await page.reload();
  await expect(page).toHaveURL(/space=spatial/);
  await expect(page.getByText("Dans l'espace", { exact: true })).toHaveAttribute('data-state', 'on');

  const analysis = page.locator('details').filter({ hasText: 'Méthode d’analyse' });
  await analysis.locator('summary').click();
  await expect(analysis).toContainText('Repère : espace (x, y, z)');

  await page.getByRole('button', { name: 'Copier le lien', exact: true }).click();
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  expect(shared).toContain('space=spatial');

  await page.getByText('Dans le plan', { exact: true }).click();
  await page.waitForURL((url) => !url.searchParams.has('space'));
});

test('l’intro plein écran se ferme et se rejoue', async ({ page }) => {
  await page.goto('/spark?intro=1');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  const introBox = await dialog.boundingBox();
  expect(introBox).toMatchObject({ x: 0, y: 0, ...viewport });
  await expect(dialog.locator('img[src="/brand/si-spark-logo.png"]')).toBeVisible();
  await expect(dialog.getByRole('heading', { name: /SI-Spark/ })).toBeVisible();
  await dialog.getByRole('button', { name: /Entrer dans SI-Spark/ }).click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: /Revoir l.intro/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('la méthode d’analyse expose les classes et contacts calculés', async ({ page }) => {
  await page.goto('/spark?m=bielle-manivelle');
  const analysis = page.locator('details').filter({ hasText: 'Méthode d’analyse' });
  await analysis.locator('summary').click();
  await expect(analysis.getByRole('heading', { name: 'Classes d’équivalence' })).toBeVisible();
  await expect(analysis).toContainText('4 classes · 4 contacts');
  await expect(analysis.getByRole('heading', { name: 'Contacts cinématiques' })).toBeVisible();
  await expect(analysis.getByText('IA serveur', { exact: true })).toBeVisible();
  await expect(analysis).toContainText('relecture humaine obligatoire');
  await expect(analysis.getByRole('link', { name: 'COR-139' })).toHaveAttribute('href', /COR-139/);
});

test('SVG, PNG et TikZ produisent de vrais fichiers', async ({ page }) => {
  await page.goto('/spark?m=bielle-manivelle');
  const svg = await saved(page, 'SVG');
  expect(svg.file.suggestedFilename()).toBe('bielle-manivelle.svg');
  const text = svg.bytes.toString('utf8');
  expect(text).toContain('<svg');
  expect(text).not.toContain('var(--');

  const png = await saved(page, 'PNG');
  expect(png.bytes.subarray(1, 4).toString()).toBe('PNG');
  expect(png.bytes.readUInt32BE(16)).toBeGreaterThan(1000);

  const tikz = await saved(page, 'TikZ');
  expect(tikz.bytes.toString('utf8')).toMatch(/\\begin\{tikzpicture\}[\s\S]+\\end\{tikzpicture\}/);
});

test('le dossier d’étude JSON et CSV contient les valeurs recalculées', async ({ page }) => {
  await page.goto('/spark?m=bielle-manivelle&r=45&l=140');
  const json = await saved(page, 'Rapport JSON');
  const report = JSON.parse(json.bytes.toString('utf8'));
  expect(report.format).toBe('kinetix-spark-report');
  expect(report.parameters).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'r', value: 45, unit: 'mm' }),
      expect.objectContaining({ id: 'l', value: 140, unit: 'mm' }),
    ]),
  );
  expect(report.mobility).toMatchObject({ m: 1, h: 0 });
  expect(report.pose.outputs.length).toBeGreaterThanOrEqual(2);

  const csv = await saved(page, 'Rapport CSV');
  expect(csv.bytes.toString('utf8')).toContain('Rayon de manivelle');
  expect(csv.bytes.toString('utf8')).toContain('Contacts cinématiques');

  await page.getByText("Dans l'espace", { exact: true }).click();
  const spatial = await saved(page, 'Rapport JSON');
  expect(JSON.parse(spatial.bytes.toString('utf8')).analysisSpace).toBe('spatial');
});

test('cinq mécanismes représentatifs dessinent et calculent sans erreur navigateur', async ({ page }) => {
  const mechanisms = [
    ['bielle-manivelle', 'Bielle-manivelle'],
    ['quatre-barres', 'Quatre barres'],
    ['bras-3r', 'Bras robot 3R'],
    ['train-epicycloidal', 'Train épicycloïdal'],
    ['plateforme-guillesee', 'Plateforme à double glissière'],
  ] as const;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const [id, name] of mechanisms) {
    await page.goto(`/spark?m=${id}`);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.locator('section[aria-label="Schéma"] svg').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Rapport JSON', exact: true })).toBeEnabled();
  }
  expect(errors).toEqual([]);
});

test('la recherche isostatique retourne un résultat calculé dans le worker', async ({ page }) => {
  await page.goto('/spark?m=bielle-manivelle');
  await page.getByRole('button', { name: 'Chercher', exact: true }).click();
  await expect(page.getByText(/Dans l’espace, h =/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/combinaison/)).toBeVisible();
});

test("l'image importée reste explicite quand le fournisseur serveur n'est pas configuré", async ({
  page,
}) => {
  await page.goto('/spark');
  await page.getByLabel('Image de mécanisme').setInputFiles({
    name: 'mechanisme.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await expect(page.getByText('Image prête')).toBeVisible();
  await page.getByRole('button', { name: 'Analyser l’image' }).click();
  await expect(page.getByText(/Analyse d’image.*n'est pas configurée/)).toBeVisible();
});

test("un énoncé inconnu, sans clé d'API, explique pourquoi rien n'est tracé", async ({ page }) => {
  await page.goto('/spark');
  await page.getByRole('textbox').first().fill('Un grille-pain connecté');
  await page.getByRole('button', { name: 'Tracer' }).click();
  await expect(page.getByText(/n'est pas configurée/)).toBeVisible();
});

test('une panne du serveur reste lisible et laisse le moteur local utilisable', async ({ page }) => {
  const providers = [
    {
      id: 'gemini',
      model: 'test',
      configured: true,
      circuit: 'closed',
      lastSuccessAt: null,
      lastFailure: null,
    },
  ];
  await page.route('**/api/ai/health', (route) =>
    route.fulfill({ json: { state: 'unverified', timeoutMs: 5000, telemetry: [], providers } }),
  );
  await page.route('**/api/ai/spark', (route) => route.fulfill({ status: 200, body: '<html>panne</html>' }));
  await page.goto('/spark');
  await page.getByRole('textbox').first().fill('Un grille-pain connecté');
  await page.getByRole('button', { name: 'Tracer' }).click();
  await expect(page.getByText(/réponse illisible du serveur/)).toBeVisible();
  await page.getByRole('button', { name: EXAMPLE }).click();
  await expect(page).toHaveURL(/m=bielle-manivelle/);
});
