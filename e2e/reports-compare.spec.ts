/**
 * e2e/reports-compare.spec.ts
 *
 * Sorting a report preview by its headings, and the compare page lighting up
 * one campaign in its legend and table together.
 */
import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

const amount = (text: string | null): number => Number((text ?? '').replace(/[^\d.]/g, ''));

test('report headings sort the preview, biggest first, then the other way', async ({ page }) => {
  await signIn(page, 'analyst@example.com', 'analyst1234');
  await page.getByRole('link', { name: 'Reports' }).click();
  await page.getByLabel('Group rows by').selectOption({ label: 'Campaign' });

  const table = page.locator('.report-table');
  const heading = table.getByRole('columnheader', { name: /Impressions/ });
  await expect(heading).toBeVisible();
  const index = await table
    .locator('thead th')
    .evaluateAll((cells) => cells.findIndex((cell) => /Impressions/.test(cell.textContent ?? '')));
  const column = table.locator(`tbody tr > :nth-child(${index + 1})`);
  await expect(column.first()).toHaveText(/\d/);
  expect(await column.count()).toBeGreaterThan(1);

  await heading.getByRole('button').click();
  await expect(heading).toHaveAttribute('aria-sort', 'descending');
  const down = (await column.allTextContents()).map(amount);
  expect(down).toEqual([...down].sort((a, b) => b - a));

  await heading.getByRole('button').click();
  await expect(heading).toHaveAttribute('aria-sort', 'ascending');
  const up = (await column.allTextContents()).map(amount);
  expect(up).toEqual([...up].sort((a, b) => a - b));
});

test('pointing at a campaign lights it up in the legend and the table', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('link', { name: 'Compare' }).click();

  const legend = page.locator('.legend li');
  await expect(legend).toHaveCount(2);
  const first = (await legend.first().textContent())?.trim() ?? '';

  await legend.first().hover();
  await expect(legend.nth(1)).toHaveAttribute('data-dim', 'true');
  const columns = page.locator('.compare-table thead th[data-focus]');
  await expect(columns.filter({ hasText: first })).toHaveAttribute('data-focus', 'on');
  await expect(columns.filter({ hasNotText: first })).toHaveAttribute('data-focus', 'off');

  // And from the table back to the legend.
  await page.locator('.compare-table tbody tr').first().locator('td').nth(1).hover();
  await expect(legend.first()).toHaveAttribute('data-dim', 'true');
  await expect(legend.nth(1)).not.toHaveAttribute('data-dim');
});
