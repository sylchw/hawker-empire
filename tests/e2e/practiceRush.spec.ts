import { expect, test, type Page } from '@playwright/test';

async function choose(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).click();
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true }).click();
}

test('a new player can tap in a practice rush within 45 seconds', async ({ page }) => {
  await page.clock.install();
  await choose(page);
  const offer = page.getByRole('dialog', { name: 'Try a Lunch Rush' });
  let elapsed = 0;
  while (elapsed < 45_000 && !(await offer.isVisible())) {
    await page.clock.runFor(250);
    elapsed += 250;
  }
  const cashBefore = await page.getByLabel('Business summary').textContent();
  await offer.getByRole('button', { name: 'Try it now' }).click();
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  const plate = rush.locator('.rush-plate').first();
  while (elapsed < 45_000 && (await rush.getAttribute('data-taps')) === '0') {
    await page.clock.runFor(250);
    elapsed += 250;
    await plate.dispatchEvent('pointerdown');
  }
  expect(Number(await rush.getAttribute('data-taps'))).toBeGreaterThan(0);
  expect(elapsed).toBeLessThanOrEqual(45_000);
  await page.clock.runFor(11_000);
  await expect(page.getByRole('dialog', { name: 'Practice over' })).toBeVisible();
  await expect(page.getByLabel('Business summary')).toHaveText(cashBefore!);
});

test('the practice rush can be skipped', async ({ page }) => {
  await page.clock.install();
  await choose(page);
  const offer = page.getByRole('dialog', { name: 'Try a Lunch Rush' });
  for (let i = 0; i < 180 && !(await offer.isVisible()); i++) await page.clock.runFor(250);
  await offer.getByRole('button', { name: 'Skip practice' }).click();
  await expect(offer).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Lunch Rush' })).toHaveCount(0);
});
