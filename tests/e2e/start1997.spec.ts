import { expect, test } from '@playwright/test';

test('the 1997 card opens a run at the fair in January 1997 with $10,000', async ({ page }) => {
  await page.goto('/?new');
  await page.goto('/');
  const card = page.getByRole('button', { name: /1997 The Bid/ });
  await expect(card).toBeEnabled();
  await expect(card).not.toContainText('Coming soon');
  await card.click();
  await page.getByRole('button', { name: /Chicken rice/ }).first().click();
  const stats = page.getByLabel('Business summary');
  await expect(stats).toContainText('1997');
  await expect(stats).toContainText('$10,000');
  await expect(page.getByRole('button', { name: /1965 Pushcart/ })).toHaveCount(0);
});
