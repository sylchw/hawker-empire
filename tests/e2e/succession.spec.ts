import { expect, test } from '@playwright/test';

test('a tiring 1997 founder prepares an apprentice on the People tab', async ({ page }) => {
  await page.goto('/?new&y1997&at=156&rich');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'People' }).click();
  const panel = page.getByRole('region', { name: 'Who takes over' });
  await expect(panel).toContainText('fewer plates than in your prime');
  await panel.getByRole('button', { name: /Prepare apprentice/ }).click();
  await expect(panel).toContainText('apprentice is learning the stall. Ready in 12 months.');
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('a 2015 run does not show the succession panel', async ({ page }) => {
  await page.goto('/?new&at=70');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'People' }).click();
  await expect(page.getByRole('region', { name: 'Who takes over' })).toHaveCount(0);
});
