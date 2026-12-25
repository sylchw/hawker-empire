import { expect, test } from '@playwright/test';

const book = JSON.stringify({ version: 2, pairingsFound: [], medals: [], photos: [], runsFinished: 1, pages: [], regulars: [], endings: [], looks: {} });

test('the title shows locked and unlocked twists, and a twisted run is marked as not for leaderboards', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((b) => localStorage.setItem('he.scrapbook', b), book);
  await page.goto('/?new');
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  const twists = page.getByRole('group', { name: 'Starting twist' });
  await expect(twists.getByRole('radio')).toHaveCount(9);
  await expect(twists.getByRole('radio', { name: /Standard start/ })).toBeChecked();
  await expect(twists.getByRole('radio', { name: /Halal from day one/ })).toBeDisabled();
  await expect(twists).toContainText('Locked: fill 3 scrapbook pages');
  await twists.getByRole('radio', { name: /Grandmother's rule/ }).check();
  await page.getByRole('button', { name: /Chicken rice/ }).first().click();
  await expect(page.getByText('Twisted run · not for leaderboards')).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('a standard start is not marked', async ({ page }) => {
  await page.goto('/?new');
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).first().click();
  await expect(page.getByText('Twisted run · not for leaderboards')).toHaveCount(0);
});
