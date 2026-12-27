import AxeBuilder from '@axe-core/playwright';
import { SOON } from '../../packages/lab-registry/src/index';
import { expect, test } from './fixtures';

const ATELIERS = ['/cad-3d', '/ide-3d', '/opencad', '/simlab'];
const NEW_MODULES = ['/liaisons', '/exports', '/settings', '/elec-lab', '/tp'];
const LONG_PAGES = [...ATELIERS, ...NEW_MODULES];
const PAGES = [
  '/',
  '/spark',
  '/sysml',
  '/agents',
  '/system-design/modeling-agents',
  '/system-design/modeling-agents/n8n',
  '/system-design/modeling-agents/newflow',
  '/status',
  ...ATELIERS,
  ...NEW_MODULES,
  ...SOON.map((module) => module.path),
];
const WIDTHS = [1920, 1440, 1280, 768, 390];

for (const path of PAGES) {
  test(`${path} : aucun débordement horizontal, de 390 à 1920 px`, async ({ page }) => {
    if (LONG_PAGES.includes(path)) {
      test.setTimeout(180_000);
      page.setDefaultTimeout(30_000);
    }
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible({
        timeout: LONG_PAGES.includes(path) ? 30_000 : 5_000,
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${width} px`).toBeLessThanOrEqual(0);
    }
  });

  for (const theme of ['studio', 'cathedrale']) {
    test(`${path} : aucune faute WCAG A ou AA, thème ${theme}`, async ({ page }) => {
      if (LONG_PAGES.includes(path)) {
        test.setTimeout(180_000);
        page.setDefaultTimeout(30_000);
      }
      await page.addInitScript((t) => {
        localStorage.setItem('kinetix-lab', JSON.stringify({ version: 1, state: { theme: t } }));
      }, theme);
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible({
        timeout: LONG_PAGES.includes(path) ? 30_000 : 5_000,
      });
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const found = violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
      expect(found).toEqual([]);
    });
  }
}

test('les pages à venir documentent leurs objectifs et un accès réel', async ({ page }) => {
  for (const module of SOON) {
    await page.goto(module.path);
    await expect(page.getByRole('heading', { name: 'Objectifs du module' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Disponible dès maintenant' })).toBeVisible();
    await expect(page.locator('aside').getByRole('link').first()).toBeVisible();
  }
});

test('le pied de page et /api/version annoncent le même commit', async ({ page, request }) => {
  const version = await (await request.get('/api/version')).json();
  await page.goto('/');
  await expect(page.getByText(`build ${version.shortSha}`)).toBeVisible();
});

test('la navigation, la palette et le thème fonctionnent', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Work & Build', exact: true }).click();
  await expect(page).toHaveURL('/workbench');
  await expect(page.locator('h1')).toHaveText('Votre système, du spécifié au validé');

  await page.keyboard.press('Control+k');
  const paletteSearch = page.getByPlaceholder('Un module, un mécanisme…');
  await paletteSearch.waitFor({ state: 'visible', timeout: 30_000 });
  await paletteSearch.fill('cardan');
  await paletteSearch.press('Enter');
  await expect(page).toHaveURL(/\/spark\?m=cardan/);

  await page.getByRole('button', { name: /thème clair/ }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cathedrale');
});

test('sur mobile, le menu mène à chaque module', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Agents IA', exact: true }).click();
  await expect(page).toHaveURL('/agents');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test.describe('les routes inexistantes retournent une page dédiée', () => {
  test.use({ expectedHttpErrors: ['/cinematique', '/nulle-part'] });

  test('la route Cinématique est retirée', async ({ page }) => {
    const response = await page.goto('/cinematique');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toBeVisible();
  });

  test('une adresse inconnue affiche une page dédiée', async ({ page }) => {
    await page.goto('/nulle-part');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('link', { name: /accueil/i }).first()).toBeVisible();
  });
});

test("l'exemple de « Comment ça marche » annonce les mêmes dimensions que le modèle", async ({ page }) => {
  await page.goto('/');
  const steps = page.getByRole('region', { name: 'Comment ça marche' });
  await expect(steps.getByText('« Une manivelle de 40 mm entraîne une bielle de 120 mm »')).toBeVisible();
  await expect(steps.getByText(/r = 40 mm, l = 120 mm/)).toBeVisible();
});

test("la console IA de l'accueil exécute le workflow local", async ({ page }) => {
  await page.goto('/');
  const console = page.getByRole('region', { name: 'Console de l’agent Générateur IA' });
  await console.getByLabel("Message à l'agent Générateur IA").fill('Pantographe');
  await console.getByRole('button', { name: 'Envoyer', exact: true }).click();
  await expect(console.getByText('« Pantographe » reconnu ; dimensions par défaut.').first()).toBeVisible();
  await expect(console.getByText(/m = 2, h = 0/).first()).toBeVisible();
});

test("les liens de l'en-tête sont alignés", async ({ page }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  const centre = async (name: string, role: 'link' | 'button') => {
    const box = await header.getByRole(role, { name, exact: true }).boundingBox();
    return box ? box.y + box.height / 2 : 0;
  };
  expect(Math.abs((await centre('À venir', 'button')) - (await centre('Agents IA', 'link')))).toBeLessThan(2);
});

test("le schéma de l'accueil suit le thème Cathédrale", async ({ page }) => {
  const labelColour = () =>
    page
      .locator('[data-label="A"]')
      .first()
      .evaluate((label) => getComputedStyle(label).fill);
  await page.goto('/spark');
  await page.getByRole('button', { name: /thème/i }).click();
  const expected = await labelColour();
  await page.goto('/');
  expect(await labelColour()).toBe(expected);
});
