import { expect, test } from './fixtures';

test('l’IDE exécute le sous-ensemble OpenSCAD et les vues Blender-like', async ({ page }) => {
  await page.goto('/ide-3d');
  await page.getByRole('button', { name: 'OpenSCAD', exact: true }).click();
  await page.getByRole('button', { name: /Charger l.exemple CC0/ }).click();
  await page.getByRole('button', { name: 'Exécuter', exact: true }).click();
  await expect(page.getByText('3 pièces validées et affichées.')).toBeVisible();
  await page.getByRole('button', { name: 'Face', exact: true }).click();
  await page.getByRole('button', { name: 'Atelier', exact: true }).click();
  await expect(page.getByText('Vue temps réel · matériaux PBR')).toBeVisible();
});

test('l’inspecteur applique un matériau PBR à la pièce sélectionnée', async ({ page }) => {
  await page.goto('/cad-3d');
  await page.locator('#piece-material').selectOption('inox-304');
  await expect(page.locator('#piece-material')).toHaveValue('inox-304');
  await expect(page.locator('#piece-color')).toHaveValue('#cbd5e1');
  await expect(page.getByText('Vue temps réel · matériaux PBR')).toBeVisible();
});
