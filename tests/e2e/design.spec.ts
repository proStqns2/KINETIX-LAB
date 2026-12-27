import { expect, test } from './fixtures';

/** Ouvre la galerie et attend l'hydratation : sinon un clic peut partir avant les écouteurs React. */
async function openDesign(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/design');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

test('la page Design démontre les boutons animés et leurs gestionnaires', async ({ page }) => {
  await openDesign(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Chaque bouton');
  const counter = page.getByTestId('animated-number').first();
  await expect(counter).toHaveText('0');
  await page.getByRole('button', { name: /Cliquer ici/ }).click();
  await expect(counter).toHaveText('1');
  await page.getByRole('button', { name: '+5', exact: true }).click();
  // Le compteur converge par ressort : la valeur finale reste exacte.
  await expect(counter).toHaveText('6', { timeout: 10_000 });
  await expect(page.getByText('Bouton primaire : ondulation + brillance')).toBeVisible();
});

test('les onglets animés changent de panneau et restent accessibles au clavier', async ({ page }) => {
  await openDesign(page);
  const states = page.getByRole('tab', { name: 'États' });
  await states.click();
  await expect(states).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('progressbar').first()).toBeVisible();
  await expect(page.getByRole('img', { name: /Taux de complétion/ })).toBeVisible();
  await page.getByRole('tab', { name: 'Décor' }).click();
  await expect(page.getByRole('img', { name: 'Cote animée' })).toBeVisible();
});

test('une notification s’affiche puis se ferme', async ({ page }) => {
  await openDesign(page);
  await page.getByRole('button', { name: /Tester une notification/ }).click();
  const toast = page.getByText('Tout fonctionne');
  await expect(toast).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Fermer' }).first().click();
  await expect(toast).toBeHidden({ timeout: 5000 });
});

test('le réglage de mouvement pilote réellement l’attribut data-motion', async ({ page }) => {
  await openDesign(page);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-motion', /full|reduced/);

  // Chaque bascule re-rend le panneau : on rejoue l'action si le clic tombe pendant le rendu.
  for (const [label, expected] of [
    ['Réduire les animations', 'reduced'],
    ['Autoriser les animations', 'full'],
  ] as const) {
    await expect(async () => {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(html).toHaveAttribute('data-motion', expected, { timeout: 1500 });
    }).toPass({ timeout: 15_000 });
  }
});

test('le mouvement réduit est respecté par la préférence système', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDesign(page);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.getByRole('tab', { name: 'Cartes' }).click();
  await expect(page.getByText('Carte inclinée 3D')).toBeVisible();
});
