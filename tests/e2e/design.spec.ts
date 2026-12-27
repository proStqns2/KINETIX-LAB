import { expect, test } from './fixtures';

test('la page Design démontre les boutons animés et leurs gestionnaires', async ({ page }) => {
  await page.goto('/design');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Chaque bouton');
  const counter = page.getByTestId('animated-number').first();
  await expect(counter).toHaveText('0');
  await page.getByRole('button', { name: /Cliquer ici/ }).click();
  await expect(counter).toHaveText('1');
  await page.getByRole('button', { name: '+5', exact: true }).click();
  // Le compteur converge par ressort : la valeur finale reste exacte.
  await expect(counter).toHaveText('6', { timeout: 4000 });
  await expect(page.getByText('Bouton primaire : ondulation + brillance')).toBeVisible();
});

test('les onglets animés changent de panneau et restent accessibles au clavier', async ({ page }) => {
  await page.goto('/design');
  const states = page.getByRole('tab', { name: 'États' });
  await states.click();
  await expect(states).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('progressbar').first()).toBeVisible();
  await expect(page.getByRole('img', { name: /Taux de complétion/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Décor' }).click();
  await expect(page.getByRole('img', { name: 'Cote animée' })).toBeVisible();
});

test('une notification s’affiche puis se ferme', async ({ page }) => {
  await page.goto('/design');
  await page.getByRole('button', { name: /Tester une notification/ }).click();
  const toast = page.getByText('Tout fonctionne');
  await expect(toast).toBeVisible();
  await page.getByRole('button', { name: 'Fermer' }).first().click();
  await expect(toast).toBeHidden({ timeout: 3000 });
});

test('le réglage de mouvement pilote réellement l’attribut data-motion', async ({ page }) => {
  await page.goto('/design');
  await expect(page.locator('html')).toHaveAttribute('data-motion', /full|reduced/);
  await page.getByRole('button', { name: 'Réduire les animations', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.getByRole('button', { name: 'Autoriser les animations', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
});

test('le mouvement réduit est respecté par la préférence système', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/design');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();
  // Une section révélée au défilement reste lisible sans animation.
  await page.getByRole('tab', { name: 'Cartes' }).click();
  await expect(page.getByText('Carte inclinée 3D')).toBeVisible();
});
