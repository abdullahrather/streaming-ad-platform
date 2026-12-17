/**
 * e2e/hold-to-confirm.spec.ts
 *
 * Pausing a campaign needs holding the button, which works from the keyboard too.
 */
import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('holding Space on Pause pauses the campaign; Resume needs only a click', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('link', { name: 'Electric City Car' }).first().click();
  const status = page.locator('.badges .badge').first();
  await expect(status).toHaveText('Active');

  const pause = page.getByRole('button', { name: /^Pause/ });
  await expect(pause).toHaveAccessibleName('Pause (hold to confirm)');
  await pause.focus();
  // A tap of the key is not enough.
  await page.keyboard.press('Space');
  await page.waitForTimeout(1000);
  await expect(status).toHaveText('Active');

  await page.keyboard.down('Space');
  await page.waitForTimeout(1100);
  await page.keyboard.up('Space');
  await expect(status).toHaveText('Paused');

  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(status).toHaveText('Active');
});
