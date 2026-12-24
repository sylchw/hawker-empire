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

test('negotiate: a counter-offer can be taken, and the deal fits a phone', async ({ page }) => {
  await page.goto('/?at=3');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Supplies' }).click();
  const talk = page.getByRole('region', { name: 'Negotiate a deal' });
  await talk.getByRole('button', { name: '6 months' }).click();
  await talk.getByRole('button', { name: 'Small' }).click();
  await talk.getByRole('button', { name: 'Lower price' }).click();
  await talk.getByRole('button', { name: 'Propose' }).click();
  await expect(talk).toContainText('offers half of what you asked');
  await talk.getByRole('button', { name: 'Take the counter-offer' }).click();
  await expect(talk).toContainText('Deal with Wholesaler');
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('negotiate: every control is a 44 px target', async ({ page }) => {
  await page.goto('/?at=3');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Supplies' }).click();
  const talk = page.getByRole('region', { name: 'Negotiate a deal' });
  await talk.scrollIntoViewIfNeeded();
  for (const b of await talk.getByRole('button').all()) {
    const box = (await b.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
});
