import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const EDITOR = '/system-design/modeling-agents';
const node = (page: Page, name: string) => page.locator('.react-flow__node').filter({ hasText: name });

test("l'agent répond, garde le contexte, et s'évalue sur 12 énoncés", async ({ page }) => {
  await page.goto('/agents');
  await page.getByRole('button', { name: 'Bielle-manivelle avec une bielle de 140 mm' }).click();
  await expect(page.getByText(/l = 140 mm/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Passe la bielle à 200 mm' }).click();
  await expect(page.getByText(/Modification de « Bielle-manivelle » ; l = 200 mm/).first()).toBeVisible();

  await page.getByRole('tab', { name: 'Évaluer' }).click();
  await page.getByRole('button', { name: /Lancer/ }).click();
  await expect(page.getByText('12 sur 12')).toBeVisible();
  await expect(page.getByText('Conforme', { exact: true })).toHaveCount(12);
});

test('le webhook affiché répond vraiment', async ({ page }) => {
  await page.goto('/agents');
  await page.getByRole('tab', { name: 'Webhook' }).click();
  await page.getByRole('button', { name: 'Envoyer cet appel' }).click();
  await expect(page.getByText(/HTTP 200/)).toBeVisible();
});

test('exécuter un workflow remplit le journal et l’inspecteur', async ({ page }) => {
  await page.goto(`${EDITOR}?id=isostatisme`);
  await page.getByRole('button', { name: 'Exécuter' }).click();
  await expect(page.getByText(/Calculé en/)).toBeVisible();
  await node(page, 'Isostaticien').click();
  const inspector = page.getByLabel('Inspecteur');
  await expect(inspector.getByText('Réussi')).toBeVisible();
  await expect(inspector.locator('pre')).toContainText('lineaire-annulaire');
});

test('ajouter, supprimer, annuler et rétablir un nœud', async ({ page }) => {
  await page.goto(`${EDITOR}?id=mobilite`);
  const nodes = page.locator('.react-flow__node');
  await expect(nodes).toHaveCount(9);
  await page.getByRole('button', { name: 'Auditeur', exact: true }).click();
  await expect(nodes).toHaveCount(10);
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(nodes).toHaveCount(9);
  await page.getByRole('button', { name: 'Rétablir' }).click();
  await expect(nodes).toHaveCount(10);

  await node(page, 'Solveur SVD').click();
  await page.keyboard.press('Delete');
  await expect(nodes).toHaveCount(9);
  await expect(page.getByRole('button', { name: 'Exécuter' })).toBeDisabled();
});

test('câbler à la souris accepte un port compatible et refuse les autres', async ({ page }) => {
  await page.goto(`${EDITOR}?id=mobilite`);
  const edges = page.locator('.react-flow__edge');
  await expect(edges).toHaveCount(8);
  await node(page, 'Solveur SVD').click();
  await page.keyboard.press('Delete');
  await expect(edges).toHaveCount(7);
  await page.getByRole('button', { name: 'Solveur SVD' }).click();
  await expect(node(page, 'Solveur SVD')).toHaveCount(1);

  const wire = async (slot: string) => {
    const from = await node(page, 'Solveur SVD').locator('.react-flow__handle').boundingBox();
    const to = await node(page, 'Cinématicien').locator(`[data-handleid="${slot}"]`).boundingBox();
    if (!from || !to) throw new Error('port introuvable');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();
  };
  await wire('memory');
  await expect(edges).toHaveCount(7);
  await wire('tool');
  await expect(edges).toHaveCount(8);
  await page.getByRole('button', { name: 'Exécuter' }).click();
  await expect(page.getByText(/Calculé en/)).toBeVisible();
});

test('un export se réimporte à l’identique, un fichier n8n perd ses paramètres', async ({ page }) => {
  await page.goto(`${EDITOR}?id=mobilite`);
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter en JSON' }).click();
  const path = await (await waiting).path();
  const exported = JSON.parse(await readFile(path, 'utf8'));
  expect(exported.nodes).toHaveLength(9);

  const input = page.getByLabel('Fichier de workflow');
  await input.setInputFiles({
    name: 'flux.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        name: 'Flux importé',
        nodes: [
          {
            name: 'Webhook',
            type: 'n8n-nodes-base.webhook',
            position: [0, 0],
            parameters: { jeton: 'à-ne-pas-garder' },
          },
          { name: 'HTTP', type: 'n8n-nodes-base.httpRequest', position: [240, 0], parameters: {} },
        ],
        connections: { Webhook: { main: [[{ node: 'HTTP', type: 'main', index: 0 }]] } },
      }),
    ),
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Flux importé' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exécuter' })).toBeDisabled();
  expect(await page.evaluate(() => localStorage.getItem('kinetix-lab'))).not.toContain('à-ne-pas-garder');

  await input.setInputFiles({
    name: 'x.json',
    mimeType: 'application/json',
    buffer: Buffer.from('pas du json'),
  });
  await expect(page.getByText(/Import refusé/)).toBeVisible();

  await input.setInputFiles(path);
  await expect(page.getByRole('heading', { level: 1, name: exported.name })).toBeVisible();
});

test("annuler ramène le workflow précédent, et l'adresse suit", async ({ page }) => {
  await page.goto(`${EDITOR}?id=mobilite`);
  await page.getByRole('button', { name: 'Isostaticien', exact: true }).first().click();
  await expect(page).toHaveURL(/id=isostatisme/);
  await page.locator('h1').click();
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('heading', { level: 1, name: 'Cinématicien' })).toBeVisible();
  await expect(page).toHaveURL(/id=mobilite/);
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('heading', { level: 1, name: 'Cinématicien' })).toBeVisible();
});

test('sur mobile, le panneau ouvre un autre workflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(EDITOR);
  await page.getByRole('button', { name: 'Choisir un workflow ou ajouter un nœud' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Auditeur de référence' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Auditeur de référence' })).toBeVisible();
});

for (const width of [1440, 1280, 390]) {
  test(`à ${width} px, les nœuds s'ouvrent avec un texte d'au moins 12 px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/system-design/modeling-agents?id=isostatisme');
    const viewport = page.locator('.react-flow__viewport');
    await expect(page.locator('.react-flow__node').first()).toBeVisible();
    await expect
      .poll(() =>
        viewport.evaluate((el) => {
          const { a } = new DOMMatrix(getComputedStyle(el).transform);
          const sizes = [...el.querySelectorAll('p, span')].map((t) =>
            Number.parseFloat(getComputedStyle(t).fontSize),
          );
          return Math.round(Math.min(...sizes) * a * 10) / 10;
        }),
      )
      .toBeGreaterThanOrEqual(12);
  });
}

test('les modèles n8n s’ouvrent et s’exportent sans paramètres', async ({ page }) => {
  await page.goto(`${EDITOR}/n8n`);
  await expect(page.getByRole('heading', { level: 1, name: 'Modèles n8n' })).toBeVisible();
  const card = page.locator('li').filter({ hasText: 'Météo et Wikipédia' });
  await expect(card).toBeVisible();

  const waiting = page.waitForEvent('download');
  await card.getByRole('button', { name: 'Exporter la structure' }).click();
  const path = await (await waiting).path();
  const exported = JSON.parse(await readFile(path, 'utf8'));
  expect(exported.nodes.length).toBeGreaterThan(0);
  expect(exported.nodes.every((n: { ref: string }) => n.ref === 'external')).toBe(true);
  expect(JSON.stringify(exported)).not.toContain('parameters');

  await card.getByRole('link', { name: 'Ouvrir dans l’éditeur' }).click();
  await expect(page).toHaveURL(/id=meteo-et-wikipedia/);
  await expect(page.getByRole('heading', { level: 1, name: 'Météo et Wikipédia (Ollama)' })).toBeVisible();
});

test('NewFlow importe une structure compatible sans conserver les secrets', async ({ page }) => {
  await page.goto(`${EDITOR}/newflow`);
  await expect(page.getByText('Non vérifié', { exact: true })).toBeVisible();
  const input = page.getByLabel('Fichier de workflow compatible');
  await input.setInputFiles({
    name: 'compatible.json',
    mimeType: 'application/json',
    buffer: Buffer.from('pas du json'),
  });
  await expect(page.locator('section[aria-labelledby="newflow-import"]').getByRole('alert')).toContainText(
    'JSON valide',
  );

  await input.setInputFiles({
    name: 'compatible.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        name: 'Flux compatible',
        nodes: [
          {
            name: 'Webhook',
            type: 'n8n-nodes-base.webhook',
            position: [0, 0],
            parameters: { jeton: 'ne-pas-conserver' },
          },
          { name: 'HTTP', type: 'n8n-nodes-base.httpRequest', position: [240, 0], parameters: {} },
        ],
        connections: { Webhook: { main: [[{ node: 'HTTP', type: 'main', index: 0 }]] } },
      }),
    ),
  });
  await expect(page.getByRole('status').filter({ hasText: 'Flux compatible' })).toContainText(
    'Flux compatible : 2 nœuds, 1 liaison.',
  );
  await page.getByRole('button', { name: 'Ouvrir dans l’éditeur' }).click();
  await expect(page).toHaveURL(/\/system-design\/modeling-agents$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Flux compatible' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exécuter' })).toBeDisabled();
  const stored = await page.evaluate(() => localStorage.getItem('kinetix-lab'));
  expect(stored).not.toContain('ne-pas-conserver');
});
