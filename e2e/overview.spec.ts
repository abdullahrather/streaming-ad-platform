/**
 * e2e/overview.spec.ts
 *
 * The overview's loading state, KPI sparklines and the counting numbers, which
 * stay still for reduced motion.
 */
import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('shows a skeleton while loading, then KPIs with sparklines', async ({ page }) => {
  // Holds the first data back, so the loading state stays long enough to see.
  await page.route(/\/campaigns\/analytics/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('/');
  await page.getByLabel('Email').fill('advertiser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('advert1234');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Loading…' })).toBeVisible();
  const impressions = page.locator('.kpi').filter({ hasText: 'Impressions' }).locator('dd').first();
  await expect(impressions).toHaveText(/\d/);
  await expect(page.locator('.kpi .sparkline')).toHaveCount(4);
  await expect(page.getByRole('status').filter({ hasText: 'Loading…' })).toBeHidden();
});

test('with reduced motion, a new range shows its numbers without counting', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await signIn(page, 'advertiser@example.com', 'advert1234');

  const impressions = page.locator('.kpi').filter({ hasText: 'Impressions' }).locator('dd').first();
  await expect(impressions).toHaveText(/\d/);
  const before = await impressions.textContent();
  await page.getByRole('button', { name: '30 days' }).click();
  await expect(impressions).not.toHaveText(before ?? '');

  const landed = await impressions.textContent();
  await page.waitForTimeout(150);
  await expect(impressions).toHaveText(landed ?? '');
  await context.close();
});
