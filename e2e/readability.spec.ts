/**
 * e2e/readability.spec.ts
 *
 * On a laptop screen, no text on the main pages is smaller than 12 px, in the
 * dark theme or the light one.
 */
import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers';

/** The smallest font size of any visible text, with where it is. */
const smallestText = (page: Page) =>
  page.evaluate(() => {
    let smallest = { size: Infinity, where: '' };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      if (!element || !node.textContent?.trim()) continue;
      if (!element.checkVisibility({ visibilityProperty: true })) continue;
      const size = parseFloat(getComputedStyle(element).fontSize);
      if (size < smallest.size) {
        smallest = {
          size,
          where: `${element.tagName.toLowerCase()}.${element.className}: ${node.textContent.trim()}`,
        };
      }
    }
    return smallest;
  });

for (const theme of ['dark', 'light']) {
  test(`main pages have no text under 12 px in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript(
      (choice) => localStorage.setItem('streaming-ad-platform-theme', choice),
      theme,
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page, 'advertiser@example.com', 'advert1234');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    const pages: Array<[string, () => Promise<unknown>]> = [
      ['Overview', async () => undefined],
      ['Campaign', () => page.getByRole('link', { name: 'Electric City Car' }).first().click()],
      ['Reports', () => page.getByRole('link', { name: 'Reports' }).click()],
      ['Billing', () => page.getByRole('link', { name: 'Billing' }).click()],
      ['Account', () => page.getByRole('link', { name: 'Account' }).click()],
    ];
    for (const [name, open] of pages) {
      await open();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      const smallest = await smallestText(page);
      expect(smallest.size, `${name}: ${smallest.where}`).toBeGreaterThanOrEqual(12);
    }
  });
}

test('on a phone the campaign schedule has no text under 12 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await page.getByLabel('Campaign name').fill('Phone Check');
  await page.getByLabel('Advertiser').fill('Brightline Media');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText('Germany').click();
  await page.getByText('Connected TV').click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('.hour').first()).toBeVisible();

  const smallest = await smallestText(page);
  expect(smallest.size, smallest.where).toBeGreaterThanOrEqual(12);
});
