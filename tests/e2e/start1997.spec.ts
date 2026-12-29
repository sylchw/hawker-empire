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

test('a 1997 stall shows its era and the old-days look on a phone, and the top bar still fits', async ({ page }, info) => {
  await page.goto('/?new');
  await page.goto('/');
  await page.getByRole('button', { name: /1997 The Bid/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).first().click();
  await expect(page.getByLabel('Business summary')).toContainText('Bids and crises');
  const boxes = await page.getByLabel('Business summary').locator(':scope > div').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })));
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      expect(a.r <= b.l + 0.5 || b.r <= a.l + 0.5 || a.b <= b.t + 0.5 || b.b <= a.t + 0.5).toBe(true);
    }
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
  if (info.project.name === 'chromium-phone') await page.screenshot({ path: '/tmp/stall-1997-phone.png' });
});

test('a 2015 stall shows its own era name', async ({ page }) => {
  await page.goto('/?new');
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).first().click();
  await expect(page.getByLabel('Business summary')).toContainText('Going viral');
});
