import { expect, test, type Page } from '@playwright/test';

/** Plays the Daily Rush on screen, tapping a plate now and then, until it ends. */
async function playRush(page: Page) {
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush).toBeVisible();
  const plate = rush.locator('.rush-plate').first();
  for (let i = 0; i < 120 && (await rush.isVisible()); i++) {
    await page.clock.runFor(500);
    if (await plate.isVisible()) await plate.dispatchEvent('pointerdown').catch(() => {});
  }
  await expect(rush).toBeHidden();
}

test.setTimeout(60_000);

test('the Daily Rush counts today once, earlier days are practice, and the result copies as share text', async ({ page, context, browserName }) => {
  await page.clock.install({ time: new Date(2027, 0, 10, 12, 0) });
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('he.daily'));
  await page.goto('/');
  await page.getByRole('button', { name: /Daily Rush/ }).click();
  await expect(page.getByRole('heading', { name: 'Daily Rush 41' })).toBeVisible();
  await expect(page.getByText('Days played: 0')).toBeVisible();
  await expect(page.getByText(/Twist|No twist/)).toBeVisible();
  await page.getByRole('button', { name: 'Play today’s rush' }).click();
  await playRush(page);
  await expect(page.getByRole('status')).toHaveText('Counted for today.');
  await expect(page.getByText('Days played: 1')).toBeVisible();
  await expect(page.getByText(/^Hawker Empire Daily Rush 41 (⭐+|☆) \d+ served, best streak \d+ 🔥$/)).toBeVisible();
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy the result' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Hawker Empire Daily Rush 41 /);
  }
  await page.getByRole('button', { name: 'Play for practice' }).click();
  await playRush(page);
  await expect(page.getByRole('status')).toContainText('Practice only');
  await page.getByRole('group', { name: 'Other days' }).getByRole('button', { name: 'Earlier day' }).click();
  await expect(page.getByRole('heading', { name: 'Daily Rush 40' })).toBeVisible();
  await expect(page.getByText(/Only today’s rush counts/)).toBeVisible();
  await page.getByRole('button', { name: 'Play for practice' }).click();
  await playRush(page);
  await expect(page.getByText('Days played: 1')).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});
