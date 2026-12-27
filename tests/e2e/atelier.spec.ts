import { expect, test } from './fixtures';

/** Durée mesurée : « 12 ms », « 0,4 ms » ou « 1,23 s ». */
const DURATION = /[0-9]+(?:,[0-9]+)? ms|[0-9]+(?:,[0-9]+)? s/;

/** Ouvre un atelier après hydratation : les clics ne doivent pas partir trop tôt. */
async function open(page: import('@playwright/test').Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

test('l’IDE 3D chronomètre les trois phases réelles du noyau', async ({ page }) => {
  await open(page, '/ide-3d');
  // Aucune exécution n'a encore eu lieu : le fil d'étapes n'existe pas.
  await expect(page.getByTestId('step-trail')).toHaveCount(0);

  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.getByText(/pièces validées et affichées/)).toBeVisible();

  const trail = page.getByTestId('step-trail').first();
  await expect(trail).toBeVisible();
  await expect(trail).toContainText('Analyse du source');
  await expect(trail).toContainText('Évaluation des booléens');
  await expect(trail).toContainText('Maillage de la scène');
  await expect(trail).toContainText('total');
  // Les étapes terminées affichent une durée mesurée, pas un libellé décoratif.
  await expect(trail.getByTestId('step-trail-status').first()).toHaveText(DURATION);
  await expect(page.getByTestId('result-flash').first()).toBeAttached();
});

test('les mesures de l’atelier suivent le modèle et affichent un écart', async ({ page }) => {
  await open(page, '/opencad');
  await expect(page.getByText(/pièces validées et affichées/)).toBeVisible();

  await expect(page.getByTestId('stat-parts')).toContainText('Pièces');
  await expect(page.getByTestId('stat-vertices')).toContainText('Sommets');
  await expect(page.getByTestId('stat-kernel')).toContainText(DURATION);
  await expect(page.getByTestId('stat-phases')).toContainText('3/3');

  // Deuxième exécution du même source : l'écart calculé est nul.
  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.getByTestId('stat-parts').getByTitle(/Écart avec l’exécution précédente/)).toHaveText(
    '=',
  );
});

test('l’analyse statique du source est réelle et visible', async ({ page }) => {
  await open(page, '/opencad');
  const survey = page.getByTestId('source-survey');
  await expect(survey).toContainText('lignes');
  // Le source d'exemple peut n'avoir qu'un seul booléen : l'accord est réel.
  await expect(survey).toContainText(/booléens?/);
});

test('le mouvement réduit conserve les mesures et les étapes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/ide-3d');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.getByText(/pièces validées et affichées/)).toBeVisible();
  await expect(page.getByTestId('step-trail').first()).toContainText('total');
  await expect(page.getByTestId('stat-phases')).toContainText('3/3');
});
