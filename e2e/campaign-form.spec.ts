/**
 * e2e/campaign-form.spec.ts
 *
 * The campaign form: its steps check what you typed before moving on, chips and
 * a dragged hour strip become the campaign's targeting, and an edit can be saved
 * from any step.
 */
import { expect, test, type Page } from '@playwright/test';
import { hold, signIn } from './helpers';

const dragHours = async (page: Page, from: number, to: number) => {
  const start = await page.locator(`[data-hour="${from}"]`).boundingBox();
  const end = await page.locator(`[data-hour="${to}"]`).boundingBox();
  if (!start || !end) throw new Error('Hour strip not visible');
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 10 });
  await page.mouse.up();
};

test('a later step waits until the earlier steps are filled in', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('button', { name: 'New campaign' }).click();

  await page.getByRole('button', { name: 'Budget' }).click();
  await expect(page.getByRole('button', { name: 'Basics' })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(page.getByLabel('Campaign name')).toBeFocused();

  await page.getByLabel('Campaign name').fill('Step Check');
  await page.getByLabel('Advertiser').fill('Brightline Media');
  await page.getByRole('button', { name: 'Budget' }).click();
  await expect(page.getByRole('button', { name: 'Budget' })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(page.getByRole('button', { name: 'Create campaign' })).toBeVisible();
});

test('chips and dragged hours become the new campaign’s targeting', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await page.getByLabel('Campaign name').fill('Evening Drag Test');
  await page.getByLabel('Advertiser').fill('Brightline Media');
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByText('Germany').click();
  await page.getByText('Connected TV').click();
  await page.getByRole('button', { name: 'Next' }).click();

  await dragHours(page, 18, 21);
  await expect(page.locator('.hour input:checked')).toHaveCount(4);
  await page.getByText('Sat', { exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();

  const created = page.waitForRequest(
    (request) => request.method() === 'POST' && request.url().endsWith('/campaigns'),
  );
  await page.getByRole('button', { name: 'Create campaign' }).click();
  const body = (await created).postDataJSON() as Record<string, unknown>;
  expect(body).toMatchObject({
    targetCountries: ['DE'],
    targetDevices: ['CTV'],
    activeHours: [18, 19, 20, 21],
    activeDays: [6],
  });
  await expect(page.getByRole('heading', { level: 1, name: 'Evening Drag Test' })).toBeVisible();

  // Leaves the shared database as it was. Delete needs holding: a short press does nothing.
  const remove = page.getByRole('button', { name: /^Delete/ });
  await hold(page, remove, 200);
  await page.waitForTimeout(1000);
  await expect(page.getByRole('heading', { level: 1, name: 'Evening Drag Test' })).toBeVisible();
  await hold(page, remove);
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
});

test('an edit can be saved from the first step', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');
  const link = page.getByRole('table').first().getByRole('link').first();
  const title = (await link.textContent()) ?? '';
  await link.click();
  // Waits for the campaign's page, so the overview's heading is never taken for its name.
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText(title);

  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Campaign name').fill(`${title} (edited)`);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(heading).toHaveText(`${title} (edited)`);

  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Campaign name').fill(title);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(heading).toHaveText(title);
});
