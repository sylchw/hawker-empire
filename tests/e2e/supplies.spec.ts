import { expect, test } from '@playwright/test';

test('pick a main supplier and a backup on the Supplies tab', async ({ page }, info) => {
  await page.goto('/?at=3');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Supplies' }).click();
  const uncle = page.getByRole('region', { name: 'Wet market uncle' });
  await uncle.getByRole('button', { name: 'Keep as backup ($40 a month)' }).click();
  await expect(uncle).toContainText('Backup');
  const importer = page.getByRole('region', { name: 'Importer' });
  await importer.getByRole('button', { name: 'Use as main' }).click();
  await expect(importer).toContainText('Main supplier');
  await expect(page.getByRole('region', { name: 'Wholesaler' })).not.toContainText('Main supplier');
  for (const b of await page.getByRole('main').getByRole('button').all()) {
    const box = await b.boundingBox();
    if (box && box.width > 0) expect(box.height).toBeGreaterThanOrEqual(44);
  }
  const width = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(width).toBe(true);
  if (info.project.name === 'chromium-phone') await page.screenshot({ path: '/tmp/supplies-phone.png', fullPage: true });
});
