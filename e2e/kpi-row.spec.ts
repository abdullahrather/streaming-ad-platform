/**
 * e2e/kpi-row.spec.ts
 *
 * A campaign's seven KPI tiles on a smaller laptop: when they can't share one
 * row they split four and three instead of leaving one tile alone, and no
 * number spills out of its tile.
 */
import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('seven KPI tiles split four and three and keep their numbers inside at 1200 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 750 });
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('link', { name: 'Electric City Car' }).first().click();
  const tiles = page.locator('.kpis-aligned .kpi');
  await expect(tiles).toHaveCount(7);

  const rows = await tiles.evaluateAll((items) => {
    const counts = new Map<number, number>();
    for (const item of items) {
      const top = Math.round(item.getBoundingClientRect().top);
      counts.set(top, (counts.get(top) ?? 0) + 1);
    }
    return [...counts.values()];
  });
  expect(rows, `tiles per row: ${rows.join(' + ')}`).toEqual([4, 3]);

  const spilled = await tiles.evaluateAll((items) =>
    items
      .map((item) => item.querySelector('dd'))
      .filter((value) => value && value.scrollWidth > value.clientWidth + 1)
      .map((value) => value!.textContent),
  );
  expect(spilled).toEqual([]);
});
