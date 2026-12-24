import { expect, test } from '@playwright/test';

const DISHES = ['Chicken rice', 'Char kway teow', 'Hokkien mee', 'Laksa', 'Bak chor mee', 'Roti prata', 'Nasi lemak', 'Satay', 'Kopi and toast'];

test('all nine dishes can be chosen from a screen that fits', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  for (const name of DISHES) await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
  for (const b of await page.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  if (info.project.name === 'chromium-phone') await page.screenshot({ path: '/tmp/dishes-phone.png', fullPage: true });
});

test('a new dish plays: satay opens at the fair with its own stall and plates', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /^Satay/ }).click();
  await expect(page.getByRole('img', { name: /stall/i })).toBeVisible();
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: 'Satay', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Going rate $4.0');
});
