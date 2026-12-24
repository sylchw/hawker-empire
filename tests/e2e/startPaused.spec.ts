import { expect, test } from '@playwright/test';

test('a new run waits paused, with 1× marked, until the player starts it', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).click();
  const clock = page.getByRole('group', { name: 'Game speed' });
  await expect(clock.getByRole('button', { name: 'Pause', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const one = clock.getByRole('button', { name: '1×', exact: true });
  await expect(one).toHaveClass(/nudge/);
  const date = page.getByRole('definition').first();
  const before = await date.textContent();
  await page.clock.runFor(45_000);
  await expect(date).toHaveText(before!);
  await one.click();
  await expect(one).not.toHaveClass(/nudge/);
  await page.clock.runFor(21_000);
  await expect(date).not.toHaveText(before!);
});


test('order tickets stay hidden for the first fair month', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).click();
  const chit = page.getByText('Serve 1,600 plates', { exact: true });
  await expect(page.getByText('Your stall is open at the community fair', { exact: false })).toBeVisible();
  await expect(chit).toHaveCount(0);
});
