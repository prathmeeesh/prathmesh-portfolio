const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const crypto = require('node:crypto');

test('recruiters can reach work, experience, about and the unchanged CV without the film', async ({ page }) => {
  const films = [];
  page.on('request', r => { if (/\/cinematic\/.+\.webp/.test(r.url())) films.push(r.url()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Software starts with a human idea.');
  await expect(page.locator('#studio')).toContainText('2.5+ years');
  await expect(page.locator('#studio')).toContainText('including internship');
  await expect(page.locator('#studio')).toContainText('Award pending formal confirmation');
  await expect(page.locator('#studio .cte-primary')).toHaveCSS('background-color', 'rgb(245, 245, 240)');
  await page.getByRole('link', { name: 'View My Projects' }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work h2')).toBeInViewport();
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  if (await menu.isVisible()) await menu.click();
  await nav.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page.locator('#about h2')).toBeInViewport();
  if (await menu.isVisible()) await menu.click();
  await nav.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.locator('#profile h3')).toBeInViewport();
  await page.reload();
  await expect(page.locator('#profile h3')).toBeInViewport();
  const cv = await page.request.get('/Prathmesh_Pawar_CV.pdf');
  expect(cv.status()).toBe(200);
  expect(crypto.createHash('sha256').update(await cv.body()).digest('hex')).toBe('b0278fe8521f99c92e2d2ff076e80d03411cb4ee708d656deed66a073955b81f');
  expect(films).toEqual([]);
});

test('editorial projects preserve evidence boundaries and accessible responsive cards', async ({ page }) => {
  await page.goto('/#work');
  const cards = page.locator('.cte-project');
  await expect(cards.locator('h3')).toHaveText(['Folio', 'ResearchAI', 'Issue Tracker API', 'Engineering Observatory']);
  await expect(cards.nth(0)).toContainText('account, borrowing and administrative actions are disabled');
  await expect(cards.nth(0)).toContainText('not the full .NET 10 application');
  await expect(cards.nth(0).getByRole('link', { name: /Original \.NET 8 API source/ })).toHaveAttribute('href', 'https://github.com/prathmeeesh/library-api');
  await expect(cards.nth(1)).toContainText('Academic project · private source');
  await expect(cards.nth(1)).toContainText('Dr Robert Free');
  await expect(cards.nth(1).locator('a')).toHaveCount(1);
  await expect(cards.nth(1).locator('a')).toHaveAttribute('href', '/work/researchai');
  await expect(cards.nth(2)).toContainText('in-memory SQLite');
  // Planned work is separate from completed projects and explicitly labelled.
  const roadmap = page.locator('#next');
  await expect(roadmap.locator('h4').first()).toHaveText('OpsPilot');
  await expect(roadmap.locator('.cte-roadmap-label')).toHaveText(['Planned', 'Planned', 'Planned', 'Planned', 'Planned', 'Planned', 'In development']);
  await expect(roadmap.locator('a, img')).toHaveCount(0);
  await expect(cards.nth(0).locator('img')).toBeVisible();
  await expect.poll(() => cards.nth(0).locator('img').evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const a11y = await new AxeBuilder({ page }).include('#work').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(a11y.violations).toEqual([]);
});
