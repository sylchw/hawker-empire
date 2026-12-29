import { expect, test } from '@playwright/test';

const date = (page: import('@playwright/test').Page) => page.getByLabel('Business summary').locator('div').first().locator('dd');

test('a player can pause, close the browser, and come back to the same run, still paused', async ({ browser, baseURL }) => {
  const first = await browser.newContext({ baseURL: baseURL! });
  const page = await first.newPage();
  await page.clock.install();
  await page.goto('/?new');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  for (let t = 0; t < 16_000; t += 500) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: 'Pause', exact: true }).click();
  const left = await date(page).textContent();
  const cash = await page.getByLabel('Business summary').textContent();
  const saved = await first.storageState();
  await first.close();

  const second = await browser.newContext({ baseURL: baseURL!, storageState: saved });
  const back = await second.newPage();
  await back.goto('/');
  await back.getByRole('button', { name: 'Continue' }).click();
  await expect(date(back)).toHaveText(left!);
  await expect(back.getByLabel('Business summary')).toHaveText(cash!);
  await expect(back.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: 'Pause', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await second.close();
});
