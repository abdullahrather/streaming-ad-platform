/**
 * e2e/assistant.spec.ts
 *
 * The assistant's conversation and suggested changes, with the AI answers
 * stubbed so the test needs no model: suggested questions as chips, the tools
 * it looked at, and a suggestion shown as a before and after.
 */
import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers';

const json = (data: unknown) => ({
  contentType: 'application/json',
  body: JSON.stringify({ status: 'success', data }),
});

const stubAssistant = async (page: Page) => {
  await page.route('**/ai/status', (route) =>
    route.fulfill(
      json({ enabled: true, provider: 'local', model: 'test-model', reason: '', source: 'env' }),
    ),
  );
  await page.route('**/ai/ask', (route) =>
    route.fulfill(
      json({
        answer: 'Electric City Car is behind because its frequency cap limits delivery.',
        toolsUsed: ['list_campaigns', 'diagnose_campaign'],
        refused: false,
      }),
    ),
  );
};

test('a suggested question gets an answer with the tools it looked at', async ({ page }) => {
  await stubAssistant(page);
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('link', { name: 'Assistant' }).click();

  await page.getByRole('button', { name: 'Which campaigns are behind, and why?' }).click();

  await expect(page.locator('.turn-user')).toHaveText(/Which campaigns are behind/);
  await expect(page.getByRole('list', { name: 'Looked at' }).getByRole('listitem')).toHaveText([
    'campaign list',
    'delivery check',
  ]);
  await expect(page.locator('.turn-assistant .turn-text')).toHaveText(
    'Electric City Car is behind because its frequency cap limits delivery.',
  );
});

test('a suggested change shows the value before and after', async ({ page }) => {
  await stubAssistant(page);
  await page.route('**/ai/campaigns/*/recommendations', (route) =>
    route.fulfill(
      json([
        {
          id: 'rec-1',
          campaignId: 'c-1',
          title: 'Raise the frequency cap',
          reason: 'The cap is the main limit on delivery.',
          change: { frequencyCapPerDay: 5 },
          before: { frequencyCapPerDay: 3 },
          status: 'PENDING',
          decidedAt: null,
          createdAt: new Date().toISOString(),
        },
      ]),
    ),
  );
  await signIn(page, 'advertiser@example.com', 'advert1234');
  await page.getByRole('link', { name: 'Electric City Car' }).first().click();

  const change = page.locator('dl.changes');
  await expect(change.locator('dt')).toHaveText('Frequency cap per day');
  await expect(change.locator('del')).toHaveText('3');
  await expect(change.locator('ins')).toHaveText('5');
  await expect(page.getByText('Waiting for approval')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply change' })).toBeVisible();
});
