import { expect, test } from './fixtures';

const resultValue = (page: import('@playwright/test').Page, label: string) =>
  page.getByText(label, { exact: true }).locator('xpath=..').locator('dd');

test('RDM Lab charge le preset de deep link et calcule la flexion', async ({ page }) => {
  await page.goto('/rdm-lab?beam=console-acier');
  await expect(page.locator('h1')).toHaveText('RDM Lab · poutres et flexion');
  await expect(page.getByLabel('Poutre de référence')).toHaveValue('console-acier');
  // Console acier : Mmax = F·L = 1000 N·m ; σmax = Mmax·c/I = 12 MPa ; vmax = F·L³/(3EI) = 0,0004 m.
  await expect(resultValue(page, 'Moment maximal Mmax')).toHaveText(/1[\s ]*000 N·m/);
  await expect(resultValue(page, 'Contrainte maximale σmax')).toHaveText(/12 MPa/);
  await expect(resultValue(page, 'Flèche maximale vmax')).toHaveText(/0[.,]0004 m/);
});

test('RDM Lab recalcule la flexion à chaque nouveau paramètre', async ({ page }) => {
  await page.goto('/rdm-lab?beam=appuyee-alu');
  await expect(page.getByLabel('Poutre de référence')).toHaveValue('appuyee-alu');
  const momentBefore = await resultValue(page, 'Moment maximal Mmax').innerText();
  const flècheBefore = await resultValue(page, 'Flèche maximale vmax').innerText();
  await page.getByLabel('Longueur L', { exact: true }).fill('3');
  const momentAfter = await resultValue(page, 'Moment maximal Mmax').innerText();
  const flècheAfter = await resultValue(page, 'Flèche maximale vmax').innerText();
  // Charge répartie : Mmax = q·L²/8 et vmax ∝ L⁴ ; les deux doivent changer.
  expect(momentAfter).not.toBe(momentBefore);
  expect(flècheAfter).not.toBe(flècheBefore);
});

test('RDM Lab retombe sur le preset par défaut pour un identifiant inconnu', async ({ page }) => {
  await page.goto('/rdm-lab?beam=inconnu');
  await expect(page.getByLabel('Poutre de référence')).toHaveValue('console-acier');
  await expect(resultValue(page, 'Moment maximal Mmax')).toHaveText(/1[\s ]*000 N·m/);
});

test('RDM Lab refuse une section invalide sans faux résultat', async ({ page }) => {
  await page.goto('/rdm-lab?beam=console-acier');
  await page.getByLabel('Section').selectOption('tube');
  await page.getByLabel('Diamètre extérieur D', { exact: true }).fill('0.06');
  await page.getByLabel('Diamètre intérieur d', { exact: true }).fill('0.08');
  await expect(page.getByRole('alert')).toContainText('diamètre intérieur');
});

test('Thermal Lab calcule la résistance, la conductance et le flux de la paroi', async ({ page }) => {
  await page.goto('/thermal-lab');
  await expect(page.locator('h1')).toHaveText('Thermal Lab · conduction paroi');
  // Paroi par défaut : PSE 0,08 m + brique 0,2 m, hᵢ = 8, hₑ = 25.
  await expect(resultValue(page, 'Résistance totale Rt')).toHaveText(/[0-9]+([.,][0-9]+)?(e[0-9]+)? m²·K\/W/);
  await expect(resultValue(page, 'Conductance U')).toHaveText(/[0-9]+([.,][0-9]+)?(e[0-9]+)? W\/(m²·K)/);
  await expect(resultValue(page, 'Flux de chaleur Φ')).toHaveText(/[0-9]+([.,][0-9]+)?(e[0-9]+)? W/);
});

test('Thermal Lab recalcule le flux quand la surface change', async ({ page }) => {
  await page.goto('/thermal-lab');
  const fluxBefore = await resultValue(page, 'Flux de chaleur Φ').innerText();
  await page.getByLabel('Surface S', { exact: true }).fill('40');
  const fluxAfter = await resultValue(page, 'Flux de chaleur Φ').innerText();
  // Le flux est proportionnel à la surface : il doit doubler environ.
  const numberOf = (text: string) => Number(text.match(/-?\d+(?:\.\d+)?/)?.[0] ?? '0');
  expect(numberOf(fluxAfter)).toBeGreaterThan(numberOf(fluxBefore));
});

test('Thermal Lab compose une paroi multicouche et affiche les chutes', async ({ page }) => {
  await page.goto('/thermal-lab');
  await page.getByRole('button', { name: 'Ajouter une couche' }).click();
  await expect(page.getByRole('status')).toContainText('Couche ajoutée.');
  await expect(page.getByText('Couche 3')).toBeVisible();
  await expect(page.getByText(/Chute de température par couche/)).toBeVisible();
  await expect(page.locator('figure[aria-label="Courbe de température traversant la paroi"]')).toBeVisible();
});

test('TP05 ouvre RDM Lab et TP06 ouvre Thermal Lab', async ({ page }) => {
  await page.goto('/tp?tp=tp05');
  const objective = page.locator('section[aria-labelledby="tp-objective-title"]');
  await expect(
    objective.getByRole('heading', { name: 'TP05 · Flèche et contrainte d’une poutre', exact: true }),
  ).toBeVisible();
  await objective.getByRole('link', { name: 'Ouvrir /rdm-lab' }).click();
  await expect(page).toHaveURL(/\/rdm-lab/);

  await page.goto('/tp?tp=tp06');
  const objective2 = page.locator('section[aria-labelledby="tp-objective-title"]');
  await expect(
    objective2.getByRole('heading', { name: 'TP06 · Conduction à travers une paroi', exact: true }),
  ).toBeVisible();
  await objective2.getByRole('link', { name: 'Ouvrir /thermal-lab' }).click();
  await expect(page).toHaveURL(/\/thermal-lab/);
});
