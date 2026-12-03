import { test, expect } from '@playwright/test';

async function createBoard(page: import('@playwright/test').Page) {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-reeo-ready', 'true');
  await expect(page.locator('#reeo-react-root .reeo-editor-header')).toBeVisible();
  await page.locator('.main-menu > button').first().click();
  await page.locator('#boardname').fill('React migration test');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.locator('#dialog')).toBeVisible();
  await page.locator('#dialog .close').click();
  await expect(page.locator('#dialog')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-reeo-screen', 'editor');
}

test('React owns the editor header while the existing canvas remains mounted', async ({ page }) => {
  await createBoard(page);

  const header = page.locator('#reeo-react-root .reeo-editor-header');
  await expect(header).toHaveCount(1);
  await expect(header.getByRole('navigation', { name: 'Editor tools' })).toHaveCount(2);
  await expect(header.getByRole('button', { name: 'Import board' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Export board' })).toBeVisible();
  await expect(header.getByRole('button', { name: 'Quick guide' })).toBeVisible();
  await expect(page.locator('#canvas')).toBeVisible();
  await expect(page.locator('#toolbar')).toBeVisible();
});

test('React Add button opens the existing component picker through the engine bridge', async ({
  page,
}) => {
  await createBoard(page);

  await page.locator('#reeo-add').click();
  await expect(page.locator('#list')).toBeVisible();
  await expect(page.locator('#list li').first()).toContainText('Input');
});

test('React touch controls update the existing pointer engine exactly once', async ({ page }) => {
  await createBoard(page);

  for (const tool of ['move', 'pan', 'select', 'interact'] as const) {
    const button = page.locator(`[data-touch-tool="${tool}"]`);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#canvas')).toHaveAttribute('data-tool', tool);
    await expect(page.locator('[data-touch-tool][aria-pressed="true"]')).toHaveCount(1);
  }
});

test('React header follows English, Arabic, and Egyptian Arabic locale changes', async ({
  page,
}) => {
  await createBoard(page);

  const language = page.locator('#reeo-language');
  const help = page.locator('#reeo-help');

  await language.selectOption('ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(help).toHaveAttribute('aria-label', 'دليل سريع');
  await expect(page.locator('[data-touch-tool="pan"]')).toContainText('سحب اللوحة');

  await language.selectOption('arz');
  await expect(page.locator('html')).toHaveAttribute('lang', 'arz');
  await expect(page.locator('[data-touch-tool="move"]')).toContainText('حرّك');

  await language.selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(help).toHaveAttribute('aria-label', 'Quick guide');
  await expect(page.locator('[data-touch-tool="move"]')).toContainText('Move');
});

test('React fit and zoom controls remain connected to the legacy editor API', async ({ page }) => {
  await createBoard(page);

  await expect(page.locator('#reeo-fit')).toHaveAccessibleName('Fit circuit');
  await expect(page.locator('#reeo-zoom-in')).toHaveAccessibleName('Zoom in');
  await expect(page.locator('#reeo-zoom-out')).toHaveAccessibleName('Zoom out');

  const before = await page.evaluate('zoom');
  await page.locator('#reeo-zoom-in').click();
  await expect.poll(() => page.evaluate('zoom')).toBeGreaterThan(before);
  await page.locator('#reeo-fit').click();
});
