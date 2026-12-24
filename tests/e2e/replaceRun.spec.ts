import { expect, test, type Page } from '@playwright/test';

const date = (page: Page) => page.getByLabel('Business summary').locator('div').first().locator('dd');

async function startFresh(page: Page) {
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).click();
}

test('starting a new run asks first, and the scrapbook survives either way', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.evaluate(() =>
    localStorage.setItem('he.scrapbook', JSON.stringify({ version: 1, pairingsFound: ['chickenRice:barley'], medals: [], photos: [], runsFinished: 0 })),
  );
  await page.goto('/');
  await startFresh(page);
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true }).click();
  for (let i = 0; i < 50; i++) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
    if ((await date(page).textContent()) === 'Mar 2015') break;
  }
  const kept = await date(page).textContent();
  expect(kept).not.toBe('Jan 2015');

  await page.goto('/');
  await startFresh(page);
  const ask = page.getByRole('dialog', { name: 'Start a new run?' });
  await expect(ask).toContainText(kept!);
  await expect(ask.getByRole('button', { name: 'Keep my run' })).toBeFocused();
  await ask.getByRole('button', { name: 'Keep my run' }).click();
  await expect(ask).toBeHidden();
  await expect(page.getByText('Scrapbook: 1 of 27 perfect pairings found')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(date(page)).toHaveText(kept!);

  await page.goto('/');
  await startFresh(page);
  await page.getByRole('dialog', { name: 'Start a new run?' }).getByRole('button', { name: 'Start a new run' }).click();
  await expect(date(page)).toHaveText('Jan 2015');
  await page.goto('/');
  await expect(page.getByText('Scrapbook: 1 of 27 perfect pairings found')).toBeVisible();
});
