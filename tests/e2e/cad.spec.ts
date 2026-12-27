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

test('l’IDE exporte les maillages STL, OBJ et glTF', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/ide-3d');
  await expect(page.locator('.monaco-editor').first()).toBeVisible();
  for (const [name, extension] of [
    ['Exporter STL', 'stl'],
    ['Exporter OBJ', 'obj'],
    ['Exporter glTF', 'gltf'],
  ] as const) {
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name, exact: true }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`));
  }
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
  await page.locator('[data-preset-id="engineering-bracket"]').click();
  await expect(page.getByText(/Bâti ingénierie exécuté : 8 pièces validées/)).toBeVisible();
  await page.locator('[data-preset-id="build123d-faces"]').click();
  await expect(page.getByText(/Boîtes sur faces exécuté : 7 pièces validées/)).toBeVisible();
  await page.locator('[data-preset-id="threads-scad-rod"]').click();
  await expect(page.getByText(/Tige filetée exécuté : 9 pièces validées/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Tige filetée · CC0-1.0/ })).toHaveAttribute(
    'href',
    'https://github.com/rcolyer/threads-scad/blob/master/threads.scad',
  );
});

test('OpenCAD évalue les booléens CSG et affiche un vrai solide percé', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/opencad');
  await page.locator('[data-preset-id="machined-plate-csg"]').click();
  await expect(page.getByText(/Plaque usinée \(CSG\) exécuté : 1 pièces validées/)).toBeVisible();
  await expect(page.locator('#preview-title').locator('..')).toContainText('Modèle OpenSCAD · 1 pièces');
  const solid = await page.evaluate(() => {
    const saved = localStorage.getItem('kinetix-cad-model');
    const model = saved ? JSON.parse(saved).state.model : null;
    const part = model?.parts?.[0];
    return part
      ? {
          kind: part.kind,
          vertices: part.mesh?.positions.length ?? 0,
          indices: part.mesh?.indices.length ?? 0,
        }
      : null;
  });
  // Le noyau renvoie un maillage étanche, pas une primitive : 4 perçages + 1 poche produisent
  // beaucoup plus de sommets qu’un cube ou un cylindre Three.js.
  expect(solid?.kind).toBe('mesh');
  expect(solid?.vertices ?? 0).toBeGreaterThan(1200);
  expect(solid?.indices ?? 0).toBeGreaterThan(600);
});

test('OpenCAD recharge le modèle du projet sans réexécuter le premier exemple', async ({ page }) => {
  await page.goto('/opencad');
  await page.locator('[data-preset-id="engineering-bracket"]').click();
  await expect(page.getByText(/Bâti ingénierie exécuté : 8 pièces/)).toBeVisible();
  await page.reload();
  await expect(page.locator('#preview-title').locator('..')).toContainText('8 pièces');
  await expect(page.getByText(/Source OpenCAD exécuté/)).toHaveCount(0);
  const parts = await page.evaluate(() => {
    const saved = localStorage.getItem('kinetix-project');
    return saved ? JSON.parse(saved).state.project.models.cad.parts.length : -1;
  });
  expect(parts).toBe(8);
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

test('OpenCAD propose une galerie de miniatures et un atelier redimensionnable', async ({ page }) => {
  await page.goto('/opencad');
  const preset = page.locator('[data-preset-id="engineering-bracket"]');
  await expect(preset).toBeVisible();
  await expect(preset.locator('svg polygon').first()).toBeVisible();
  await expect(page.locator('#opencad-workspace')).toBeVisible();
  await expect(page.getByRole('separator', { name: 'Redimensionner l’éditeur et l’aperçu' })).toBeVisible();
});

test('OpenCAD génère un bâti avec les dimensions saisies', async ({ page }) => {
  await page.goto('/opencad');
  await page.getByLabel('Largeur numérique du bâti').fill('100');
  await page.getByLabel('Hauteur numérique du bâti').fill('80');
  await page.getByLabel('Profondeur numérique du bâti').fill('60');
  await page.getByRole('button', { name: 'Générer et exécuter', exact: true }).click();
  await expect(page.getByText(/Bâti généré : 8 pièces · 100 × 80 × 60 mm/)).toBeVisible();
  await expect(page.locator('#preview-title').locator('..')).toContainText('8 pièces');
});

test('OpenCAD applique les modes de visualisation demandés', async ({ page }) => {
  await page.goto('/opencad');
  const exploded = page.getByRole('button', { name: 'Éclaté', exact: true });
  const rotate = page.getByRole('button', { name: 'Rotation auto', exact: true });
  const grid = page.getByRole('button', { name: 'Grille', exact: true });
  await exploded.click();
  await rotate.click();
  await grid.click();
  await expect(exploded).toHaveAttribute('aria-pressed', 'true');
  await expect(rotate).toHaveAttribute('aria-pressed', 'true');
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
});
