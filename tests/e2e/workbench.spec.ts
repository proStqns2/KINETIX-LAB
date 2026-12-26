import { expect, test } from './fixtures';

test('Liaisons conserve l’identifiant corrigé, le torseur statique et les réglages scientifiques', async ({
  page,
}) => {
  await page.goto('/liaisons');
  const mechanism = page.locator('aside select').first();
  await mechanism.selectOption('plateforme-double-glissiere');
  await expect(mechanism).toHaveValue('plateforme-double-glissiere');
  await expect(page.locator('svg text[data-label="J2"]')).toBeVisible();
  await page.getByRole('button', { name: 'Statique', exact: true }).click();
  await expect(page.getByText('Base des torseurs statiques de J1', { exact: true })).toBeVisible();
  await expect(page.getByText('Fx', { exact: true })).toBeVisible();
  await page.locator('#science-precision').selectOption('6');
  await page.getByRole('button', { name: 'Ingénieur', exact: true }).click();
  await expect(page.getByText(/Analyse ingénieur/)).toBeVisible();
});

test('La palette Ctrl K a une seule entrée et sa dernière ligne reste accessible', async ({ page }) => {
  await page.goto('/workbench');
  await expect(page.locator('kbd').filter({ hasText: 'Ctrl K' })).toHaveCount(1);
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const list = page.locator('[cmdk-list]');
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  const last = page.locator('[cmdk-item]').last();
  await expect(last).toBeVisible();
  const geometry = await last.evaluate((element) => {
    const listElement = element.closest('[cmdk-list]');
    if (!listElement) return null;
    const item = element.getBoundingClientRect();
    const container = listElement.getBoundingClientRect();
    return { itemBottom: item.bottom, containerBottom: container.bottom, height: item.height };
  });
  expect(geometry).not.toBeNull();
  expect(geometry?.height).toBeGreaterThan(0);
  expect(geometry?.itemBottom).toBeLessThanOrEqual(geometry?.containerBottom ?? 0);
});

test('Le diagnostic /liaisons conserve ses libellés, sa sélection et ses labels', async ({ page }) => {
  await page.goto('/liaisons');
  const mechanism = page.locator('aside select').first();
  await mechanism.selectOption('quatre-barres');
  await expect(page.locator('section[aria-labelledby="joint-detail-title"] dd').first()).toHaveText(
    "Bâti ↔ Barre d'entrée",
  );
  await mechanism.selectOption('plateforme-double-glissiere');
  await expect(mechanism).toHaveValue('plateforme-double-glissiere');
  await expect(page.locator('tbody tr[data-active="true"]')).toHaveCount(1);
  await expect(page.locator('tbody tr[data-active="true"]')).toHaveClass(/bg-elevated/);
  await expect(page.getByText('[bati]', { exact: true })).toBeVisible();
  await expect(page.getByText('[plateau]', { exact: true })).toBeVisible();

  const label = page.locator('svg text[data-label="J2"]');
  const frame = page.locator('svg path[stroke="var(--k-solid-1)"]').first();
  await expect
    .poll(async () => {
      const labelBox = await label.boundingBox();
      const frameBox = await frame.boundingBox();
      if (!labelBox || !frameBox) return false;
      const intersects =
        labelBox.x < frameBox.x + frameBox.width &&
        labelBox.x + labelBox.width > frameBox.x &&
        labelBox.y < frameBox.y + frameBox.height &&
        labelBox.y + labelBox.height > frameBox.y;
      return !intersects;
    })
    .toBe(true);

  const toggle = page.getByRole('button', { name: /Passer au thème/ });
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cathedrale');
  // Le bouton garde le survol après le clic et anime sa couleur pendant 150 ms.
  await page.mouse.move(0, 0);
  await expect
    .poll(() => toggle.evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe('rgba(0, 0, 0, 0)');
});

test('Le badge IA initial reste lisible pendant la vérification asynchrone', async ({ page }) => {
  await page.route('**/api/ai/health', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue();
  });
  await page.goto('/liaisons', { waitUntil: 'domcontentloaded' });
  const health = page.getByRole('link', { name: /IA/ }).first();
  await expect(health).toContainText('IA non vérifiée');
  await expect(health).toContainText('IA non configurée');
  await expect(page.getByText(/IA : lecture/)).toHaveCount(0);
});

test('Les mesures et conclusions des TP restent dans le projet après changement et rechargement', async ({
  page,
}) => {
  await page.goto('/tp?tp=tp03');
  await page.locator('#tp-measurement').fill('160');
  await page.locator('#tp-conclusion').fill('Mesure validée');
  await page.locator('#tp-choice').selectOption('tp01');
  await expect(page.locator('#tp-measurement')).toHaveValue('');
  await page.locator('#tp-choice').selectOption('tp03');
  await expect(page.locator('#tp-measurement')).toHaveValue('160');
  await expect(page.locator('#tp-conclusion')).toHaveValue('Mesure validée');
  await page.reload();
  await expect(page.locator('#tp-choice')).toHaveValue('tp03');
  await expect(page.locator('#tp-measurement')).toHaveValue('160');
});
