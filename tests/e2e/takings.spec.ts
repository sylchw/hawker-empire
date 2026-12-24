import { expect, test, type Page } from '@playwright/test';

const savedRevenue = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('he.slot.1') ?? '{}').state?.lastReport?.revenueCents as number | undefined) ?? null);

for (const speed of ['1×', '2×', '4×'] as const) {
  test(`takings land on the report figure at ${speed}`, async ({ page }) => {
    await page.clock.install();
    await page.goto('/?new');
    const takings = page.getByTestId('takings');
    await expect(takings).toContainText('Takings this month: $0');
    await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: speed, exact: true }).click();
    await page.clock.runFor(speed === '1×' ? 10_000 : 2_500);
    const mid = Number(((await takings.textContent()) ?? '').replace(/[^\d]/g, ''));
    expect(mid).toBeGreaterThan(0);
    for (let i = 0; i < 200 && !(await takings.getAttribute('data-final')); i++) await page.clock.runFor(100);
    const final = Number(await takings.getAttribute('data-final'));
    expect(final).toBe(await savedRevenue(page));
  });
}

test('no decision sheet covers a running tally unless the player taps', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true }).click();
  const layer = page.getByTestId('fx-layer');
  let sawTally = false;
  for (let i = 0; i < 900; i++) {
    await page.clock.runFor(100);
    if ((await layer.getAttribute('data-active')) === 'tally') {
      sawTally = true;
      await expect(page.getByRole('dialog')).toHaveCount(0);
    } else if (sawTally && (await page.getByRole('dialog').count()) > 0) break;
  }
  expect(sawTally).toBe(true);
});

test('the bid sheet at the end of the fair also waits for the tally', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).click();
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true }).click();
  const layer = page.getByTestId('fx-layer');
  const bid = page.getByRole('dialog', { name: 'Bid for a stall' });
  for (let i = 0; i < 700 && !(await bid.isVisible()); i++) {
    if ((await layer.getAttribute('data-active')) === 'tally') expect(await bid.isVisible()).toBe(false);
    const other = page.getByRole('dialog');
    if ((await other.count()) > 0 && (await layer.getAttribute('data-active')) !== 'tally') await other.first().getByRole('button').last().click();
    await page.clock.runFor(100);
  }
  await expect(bid).toBeVisible();
  expect(await layer.getAttribute('data-active')).not.toBe('tally');
});
