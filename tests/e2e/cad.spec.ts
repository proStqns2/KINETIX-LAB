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

test('OpenCAD importe et exécute un source .scad', async ({ page }) => {
  await page.goto('/opencad');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('OpenCAD · du source au modèle');
  await expect(page.getByText(/Source OpenCAD exécuté : 3 pièces validées/)).toBeVisible();
  await page.getByLabel('Importer un source OpenCAD').setInputFiles({
    name: 'piece.scad',
    mimeType: 'text/plain',
    buffer: Buffer.from('cube([4, 5, 6], center = true);'),
  });
  await expect(page.getByText(/piece\.scad importé et exécuté : 1 pièces validées/)).toBeVisible();
  await expect(page.locator('#preview-title').locator('..')).toContainText('Modèle OpenSCAD · 1 pièces');
});

test('OpenCAD charge les presets mécanique et leurs sources documentées', async ({ page }) => {
  await page.goto('/opencad');
  await page.getByRole('button', { name: 'Bâti ingénierie', exact: true }).click();
  await expect(page.getByText(/Bâti ingénierie exécuté : 8 pièces validées/)).toBeVisible();
  await page.getByRole('button', { name: 'Boîtes sur faces', exact: true }).click();
  await expect(page.getByText(/Boîtes sur faces exécuté : 7 pièces validées/)).toBeVisible();
  await page.getByRole('button', { name: 'Tige filetée', exact: true }).click();
  await expect(page.getByText(/Tige filetée exécuté : 9 pièces validées/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Tige filetée · CC0-1.0/ })).toHaveAttribute(
    'href',
    'https://github.com/rcolyer/threads-scad/blob/master/threads.scad',
  );
});

test('OpenCAD conserve un aperçu SVG utilisable sans WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
        return Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto('/opencad');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('OpenCAD · du source au modèle');
  await expect(page.getByText(/WebGL indisponible/)).toBeVisible();
  await expect(page.getByRole('img', { name: /Modèle isométrique/ })).toBeVisible();
});

test('l’inspecteur applique un matériau PBR à la pièce sélectionnée', async ({ page }) => {
  await page.goto('/cad-3d');
  await page.locator('#piece-material').selectOption('inox-304');
  await expect(page.locator('#piece-material')).toHaveValue('inox-304');
  await expect(page.locator('#piece-color')).toHaveValue('#cbd5e1');
  await expect(page.getByText('Vue temps réel · matériaux PBR')).toBeVisible();
});
