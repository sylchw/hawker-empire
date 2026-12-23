import { expect, test } from '@playwright/test';

test('the Stall tab explains last month in plain words', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/?new');
  const panel = page.getByRole('main');
  await expect(panel).toContainText('Your first month is under way');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  for (let t = 0; t < 12_000; t += 500) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
  await expect(panel).toContainText('plates');
  await expect(panel.getByRole('heading', { name: 'Why' })).toBeVisible();
  expect(await panel.locator('.report-reasons li').count()).toBeGreaterThan(0);
  if (info.project.name.startsWith('chromium')) await page.screenshot({ path: `docs/screenshots/report-${info.project.name.replace('chromium-', '')}.png` });
});
