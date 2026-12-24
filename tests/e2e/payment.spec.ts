import { expect, test } from '@playwright/test';

test('delivery and cashless on the Menu tab once their year comes', async ({ page }) => {
  await page.goto('/?at=70');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  const pay = page.getByRole('region', { name: 'Delivery and payment' });
  await pay.scrollIntoViewIfNeeded();
  await pay.getByRole('button', { name: 'Sell on the delivery apps' }).click();
  await expect(pay.getByRole('button', { name: 'Sell on the delivery apps' })).toHaveAttribute('aria-pressed', 'true');
  await pay.getByRole('button', { name: /Take cashless payment/ }).click();
  await expect(pay).toContainText('Vouchers can be spent here');
});

test('before 2016 the apps are not there yet', async ({ page }) => {
  await page.goto('/?at=3');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('region', { name: 'Delivery and payment' })).toContainText('Delivery apps arrive in 2016.');
});
