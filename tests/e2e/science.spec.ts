import { expect, test } from './fixtures';

const resultValue = (page: import('@playwright/test').Page, label: string) =>
  page.getByText(label, { exact: true }).locator('xpath=..').locator('dd');

test('Circuit Lab charge le preset du deep link et affiche la coupure exacte −3 dB', async ({ page }) => {
  await page.goto('/elec-lab?circuit=rlc-band');
  await expect(page.locator('h1')).toHaveText('Circuit Lab · paillasse électrique');
  await expect(page.getByLabel('Circuit de référence')).toHaveValue('rlc-band');
  await expect(resultValue(page, 'Pulsation de résonance ω₀')).toHaveText(/1[\s​]*000 rad\/s/);
  await expect(resultValue(page, 'Bande passante / coupure −3 dB')).toHaveText(/200 rad\/s/);
  await expect(resultValue(page, 'Facteur de qualité Q')).toHaveText('5');
});

test('Circuit Lab relie le schéma, l’inspecteur et les paramètres', async ({ page }) => {
  await page.goto('/elec-lab?circuit=rlc-band');
  const studio = page.locator('section[aria-labelledby="circuit-schematic-title"]');
  await expect(studio.getByRole('heading', { name: 'Circuit électrique', exact: true })).toBeVisible();
  const palette = studio.locator('aside[aria-label="Bibliothèque de composants"]');
  const inspector = studio.locator('aside[aria-label="Inspecteur du composant"]');
  await palette.getByRole('button', { name: 'Bobine', exact: true }).click();
  await expect(inspector).toContainText('Bobine');
  await expect(inspector).toContainText('0,1 H');
  await page.getByLabel('Tension efficace', { exact: true }).fill('12');
  await palette.getByRole('button', { name: 'Source AC', exact: true }).click();
  await expect(inspector).toContainText('12 V');
});

test('un preset inconnu retombe sur le circuit par défaut', async ({ page }) => {
  await page.goto('/elec-lab?circuit=inconnu');
  await expect(page.locator('h1')).toHaveText('Circuit Lab · paillasse électrique');
  await expect(page.getByLabel('Circuit de référence')).toHaveValue('rlc-low');
  await expect(resultValue(page, 'Bande passante / coupure −3 dB')).not.toHaveText('N/A');
});

test('TP04 ouvre le diviseur de Circuit Lab et retrouve Thévenin/Norton', async ({ page }) => {
  await page.goto('/tp?tp=tp04');
  const objective = page.locator('section[aria-labelledby="tp-objective-title"]');
  await expect(
    objective.getByRole('heading', { name: 'TP04 · Thévenin et Norton', exact: true }),
  ).toBeVisible();
  await objective.getByRole('link', { name: 'Ouvrir /elec-lab?circuit=divider' }).click();
  await expect(page).toHaveURL(/\/elec-lab\?circuit=divider/);
  await expect(page.getByLabel('Circuit de référence')).toHaveValue('divider');
  await expect(resultValue(page, 'Tension E_th')).toHaveText('8 V');
  await expect(resultValue(page, 'Résistance R_th')).toHaveText('667 Ω');
  await expect(resultValue(page, 'Courant I_N')).toHaveText('0,012 + j0 A');
  await expect(resultValue(page, 'P active')).toHaveText('0,048 W');
});

test('TP03 enregistre la mesure, corrige le QCM et exporte les rapports', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/tp?tp=tp03');
  const objective = page.locator('section[aria-labelledby="tp-objective-title"]');
  await expect(
    objective.getByRole('heading', { name: 'TP03 · Résonance d’un filtre RLC', exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/159\.15494/)).toBeVisible();

  await page.getByLabel(/Votre mesure/).fill('160');
  await expect(page.getByText('Mesure enregistrée', { exact: true })).toBeVisible();
  await expect(resultValue(page, 'Erreur relative')).toHaveText('0,531 %');

  await objective.getByRole('button', { name: 'R', exact: true }).click();
  await objective.getByRole('button', { name: 'Vérifier ma réponse' }).click();
  await expect(objective.getByText('Bonne réponse.')).toBeVisible();

  await page.getByLabel('Conclusion du compte rendu').fill('Mesure conforme à la résonance théorique.');
  const markdown = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Markdown', exact: true }).click();
  expect((await markdown).suggestedFilename()).toMatch(/\.md$/);
  const latex = page.waitForEvent('download');
  await page.getByRole('button', { name: 'LaTeX / TikZ', exact: true }).click();
  expect((await latex).suggestedFilename()).toMatch(/\.tex$/);
});

test('l’accueil catalogue les trois ateliers scientifiques et leurs TP', async ({ page }) => {
  await page.goto('/');
  const catalog = page.locator('#modules-catalog');
  await expect(catalog.getByRole('link', { name: 'Simulations', exact: true }).first()).toHaveAttribute(
    'href',
    /\/simlab/,
  );
  await expect(catalog.getByRole('link', { name: 'Circuit Lab', exact: true }).first()).toHaveAttribute(
    'href',
    '/elec-lab',
  );
  await expect(catalog.getByRole('link', { name: 'TP & Rapports', exact: true }).first()).toHaveAttribute(
    'href',
    '/tp',
  );
  await expect(catalog.getByRole('link', { name: /TP prêt à lancer/ }).first()).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  const menu = page.getByRole('dialog');
  await expect(menu.getByRole('link', { name: 'Circuit Lab', exact: true })).toHaveAttribute(
    'href',
    '/elec-lab',
  );
  await expect(menu.getByRole('link', { name: 'TP & Rapports', exact: true })).toHaveAttribute('href', '/tp');
});
