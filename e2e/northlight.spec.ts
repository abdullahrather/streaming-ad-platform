/**
 * e2e/northlight.spec.ts
 *
 * The demo streaming site: a poster previews its episode when pointed at,
 * and the player shows an ad the way streaming players do.
 */
import { expect, test } from '@playwright/test';

test('pointing at a poster plays a silent preview, unless motion is reduced', async ({ page }) => {
  await page.goto('/watch');
  const poster = page.getByRole('list').getByRole('button').first();
  await poster.hover();
  const preview = poster.locator('video');
  await expect(preview).toHaveAttribute('data-ready', 'true');
  expect(await preview.evaluate((video: HTMLVideoElement) => video.muted)).toBe(true);

  await page.mouse.move(0, 0);
  await expect(preview).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await poster.hover();
  await page.waitForTimeout(1000);
  await expect(preview).toHaveCount(0);
});

test('a show plays an ad with its countdown, advertiser and Learn more', async ({ page }) => {
  await page.goto('/watch');
  await page.getByRole('button', { name: 'Watch now' }).click();
  const title = await page.getByRole('heading', { level: 1 }).textContent();
  expect(title).toBeTruthy();

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const ad = page.locator('.ad-ui');
  await expect(ad.getByText('Ad', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(ad.locator('.ad-count')).toHaveText(/\d:\d\d/);
  await expect(ad.getByRole('button', { name: 'Learn more' })).toBeVisible();
  await expect(ad.locator('.ad-who strong')).not.toBeEmpty();
  await expect
    .poll(() => ad.locator('.ad-progress').evaluate((bar) => bar.getBoundingClientRect().width))
    .toBeGreaterThan(0);

  await page.getByRole('button', { name: '← All shows' }).click();
  await expect(page.getByRole('heading', { name: 'All shows' })).toBeVisible();
});
