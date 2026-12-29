import { expect, test } from '@playwright/test';

test('the end-of-run summary names the successor and the Passed It On ending', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new&y1997&at=359&handed&rich');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  const summary = page.getByRole('dialog', { name: 'The end of 2026' });
  for (let i = 0; i < 80 && !(await summary.isVisible()); i++) {
    const sheet = page.getByRole('dialog').first();
    if ((await sheet.isVisible()) && !(await summary.isVisible())) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
  await expect(summary).toBeVisible();
  await expect(summary).toContainText('Run by your apprentice since 2021.');
  await expect(summary.getByRole('region', { name: 'Legacy' })).toContainText('Passed It On');
});
