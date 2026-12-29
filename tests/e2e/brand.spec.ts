import { expect, test } from './fixtures';

test('le logo RYAD INDUSTRIES suit les deux thèmes et le favicon est servi', async ({ page, request }) => {
  const logo = await request.get('/brand/ryad-industries.png');
  expect(logo.ok()).toBe(true);
  expect((await logo.body()).subarray(1, 4).toString('ascii')).toBe('PNG');
  const favicon = await request.get('/favicon.svg');
  expect(favicon.ok()).toBe(true);
  expect(await favicon.text()).toContain('viewBox="0 0 166 166"');

  await page.goto('/');
  const mark = page.locator('header a[aria-label="KINETIX LAB, accueil"] > span').first();
  await expect(mark).toBeVisible();
  expect(await mark.evaluate((element) => getComputedStyle(element).maskImage)).toContain(
    '/brand/ryad-industries.png',
  );
  const studioColor = await mark.evaluate((element) => getComputedStyle(element).color);
  await page.getByRole('button', { name: /thème clair/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cathedrale');
  const cathedralColor = await mark.evaluate((element) => getComputedStyle(element).color);
  expect(cathedralColor).not.toBe(studioColor);

  const label = page.getByText('KINETIX LAB', { exact: true });
  const box = await label.boundingBox();
  expect(box?.height).toBeLessThan(30);
});
