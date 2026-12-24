import { expect, test } from '@playwright/test';

test('fresh or frozen sits with the ingredients and says what customers think', async ({ page }) => {
  await page.goto('/?at=3');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  const box = page.getByRole('region', { name: 'Fresh or frozen' });
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByRole('button', { name: 'Fresh' })).toHaveAttribute('aria-pressed', 'true');
  await box.getByRole('button', { name: 'Frozen' }).click();
  await expect(box.getByRole('button', { name: 'Frozen' })).toHaveAttribute('aria-pressed', 'true');
  await expect(box).toContainText(/Frozen ingredients: -\d+c a plate, \w+ customers/);
});
