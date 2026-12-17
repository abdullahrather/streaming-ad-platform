/**
 * e2e/shell.spec.ts
 *
 * The frame around the pages: the command palette, the collapsible sidebar and
 * the phone menu.
 */
import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('Ctrl K opens the palette, which finds and opens a page', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');

  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', { name: 'Search or jump to…' });
  await expect(search).toBeFocused();
  await search.fill('rep');
  await expect(page.getByRole('option')).toHaveText(['ReportsPage']);
  await search.press('Enter');

  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reports' })).toHaveAttribute('aria-current', 'page');
  await expect(search).toBeHidden();
});

test('the collapsed sidebar keeps its link names and stays collapsed', async ({ page }) => {
  await signIn(page, 'advertiser@example.com', 'advert1234');

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.reload();
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('link', { name: 'Team' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Team' })).toBeVisible();
});

test('on a phone the menu button opens the sidebar and a link closes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, 'advertiser@example.com', 'advert1234');

  const team = page.getByRole('link', { name: 'Team' });
  await expect(team).toBeHidden();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await team.click();

  await expect(page.getByRole('heading', { level: 1, name: 'Team' })).toBeVisible();
  await expect(team).toBeHidden();
});
