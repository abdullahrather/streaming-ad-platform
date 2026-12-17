/**
 * e2e/campaign-detail.spec.ts
 *
 * A campaign's delivery: the pacing bar with its flight mark, and the delivery
 * check's factors, which open to show their detail.
 */
import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('the pacing bar and the delivery check’s factors', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('link', { name: 'Electric City Car' }).first().click();

  const bar = page.getByRole('progressbar', { name: 'Impression goal' });
  await expect(bar).toHaveAttribute('aria-valuenow', /\d+/);
  await expect(bar.locator('.pacing-mark')).toBeAttached();
  await expect(page.getByText(/% of the flight has passed/)).toBeVisible();

  const factor = page.locator('.factors details').first();
  const detail = factor.locator('p');
  await expect(factor.locator('summary')).toBeVisible();
  await expect(detail).toBeHidden();
  await factor.locator('summary').click();
  await expect(detail).toBeVisible();
  await expect(detail).not.toBeEmpty();
});
