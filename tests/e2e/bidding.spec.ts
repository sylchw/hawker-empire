import { expect, test, type Page, type TestInfo } from '@playwright/test';

async function expectFits(page: Page) {
  const r = await page.evaluate(() => {
    const w = window.innerWidth;
    const wide = [...document.querySelectorAll('.bid-sheet *')]
      .filter((el) => {
        const b = el.getBoundingClientRect();
        return b.width > 0 && (b.left < -0.5 || b.right > w + 0.5);
      })
      .map((el) => el.className);
    const small = [...document.querySelectorAll('.bid-sheet button')]
      .map((el) => el.getBoundingClientRect())
      .filter((b) => b.width < 43.5 || b.height < 43.5).length;
    return { scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth, wide, small };
  });
  expect(r.scroll).toBeLessThanOrEqual(r.client);
  expect(r.wide).toEqual([]);
  expect(r.small).toBe(0);
}

async function shot(page: Page, info: TestInfo, name: string) {
  if (info.project.name.startsWith('chromium')) await page.screenshot({ path: `docs/screenshots/${name}-${info.project.name.replace('chromium-', '')}.png` });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('three centres with rent, footfall and last bid, and a visible risk for overbidding', async ({ page }, info) => {
  await page.goto('/?new&bid');
  const sheet = page.getByRole('dialog', { name: 'Bid for a stall' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('radio')).toHaveCount(3);
  await expect(sheet.getByRole('radio').first()).toContainText('Assessed rent');
  await expect(sheet.getByRole('radio').first()).toContainText('Last winning bid');
  await expect(sheet).toContainText('A careful bid.');
  await expectFits(page);
  await shot(page, info, 'bid');
  const more = sheet.getByRole('button', { name: 'Bid $50 more' });
  for (let i = 0; i < 60; i++) await more.click();
  await expect(sheet).toContainText('This could sink the business.');
  await expect(sheet).toContainText('every month for 3 years');
});

test('envelopes open lowest first and the result says by how much', async ({ page }, info) => {
  await page.goto('/?new&bid');
  const sheet = page.getByRole('dialog', { name: 'Bid for a stall' });
  const more = sheet.getByRole('button', { name: 'Bid $50 more' });
  for (let i = 0; i < 40; i++) await more.click();
  await sheet.getByRole('button', { name: 'Place sealed bid' }).click();
  await expect(sheet.getByRole('status')).toContainText(/You (won|lost) the stall|You (won|lost) the bid/, { timeout: 10_000 });
  const values = await sheet.locator('.bid-envelopes li strong').allTextContents();
  const cents = values.map((v) => Number(v.replace(/[^0-9]/g, '')));
  expect([...cents].sort((a, b) => a - b)).toEqual(cents);
  await expectFits(page);
  await shot(page, info, 'bid-result');
  const open = sheet.getByRole('button', { name: 'Open my stall' });
  if (await open.isVisible()) {
    await open.click();
    await expect(sheet).toBeHidden();
  }
});

test('a lost bid can be tried again elsewhere', async ({ page }) => {
  await page.goto('/?new&bid');
  const sheet = page.getByRole('dialog', { name: 'Bid for a stall' });
  const less = sheet.getByRole('button', { name: 'Bid $50 less' });
  for (let i = 0; i < 40; i++) await less.click();
  await sheet.getByRole('button', { name: 'Place sealed bid' }).click();
  await sheet.getByRole('button', { name: 'Show all' }).click({ timeout: 2_000 }).catch(() => undefined);
  await expect(sheet.getByRole('status')).toContainText('You lost the bid by');
  await sheet.getByRole('button', { name: 'Bid somewhere else' }).click();
  await expect(sheet.getByRole('radio').first()).toBeDisabled();
  await expect(sheet.getByRole('radio').nth(1)).toHaveAttribute('aria-checked', 'true');
});

test('from the fair, the bid shows the exact set-up cost and the cash left that winning produces', async ({ page }) => {
  await page.goto('/?new&fairbid');
  const sheet = page.getByRole('dialog', { name: 'Bid for a stall' });
  const setupText = await sheet.getByTestId('bid-setup').textContent();
  const leftText = await sheet.getByTestId('bid-left').textContent();
  const money = (t: string | null) => Number((t ?? '').match(/\$([\d,]+)/)![1]!.replace(/,/g, ''));
  expect(money(setupText)).toBe(7488);
  for (let i = 0; i < 40; i++) await sheet.getByRole('button', { name: 'Bid $50 more' }).click();
  const left = money(await sheet.getByTestId('bid-left').textContent());
  expect(left).toBe(10000 - 7488);
  expect(money(leftText)).toBe(left);
  await expect(sheet.getByRole('alert')).toContainText('months of rent');
  await sheet.getByRole('button', { name: 'Place sealed bid' }).click();
  await sheet.getByRole('button', { name: 'Show all' }).click({ timeout: 2_000 }).catch(() => undefined);
  const open = sheet.getByRole('button', { name: 'Open my stall' });
  await expect(open).toBeVisible();
  await open.click();
  await expect(page.getByLabel('Business summary')).toContainText(`$${left.toLocaleString('en-US')}`);
});
