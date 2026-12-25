import { expect, test, type Page } from '@playwright/test';

const date = (page: Page) => page.getByLabel('Business summary').locator('div').first().locator('dd');
const speed = (page: Page, name: string) => page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name, exact: true });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const toIndex = (label: string) => {
  const [m, y] = label.split(' ');
  return Number(y) * 12 + MONTHS.indexOf(m ?? '');
};

async function playFor(page: Page, ms: number): Promise<void> {
  for (let t = 0; t < ms; t += 500) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
}

test('closing the tab at any point loses at most one month', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new');
  await speed(page, '4×').click();
  for (const stop of [7_300, 11_900, 3_100]) {
    await playFor(page, stop);
    const before = toIndex((await date(page).textContent()) ?? '');
    await page.goto('/');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(date(page)).not.toHaveText('');
    const after = toIndex((await date(page).textContent()) ?? '');
    expect(before - after).toBeLessThanOrEqual(1);
    expect(after).toBeGreaterThan(toIndex('Jan 2015'));
    await expect(page.getByRole('status', { name: 'News' })).toContainText('You left off in');
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await speed(page, '4×').click();
  }
});

test('an event pauses the game and explains what happened', async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.goto('/?new');
  await speed(page, '4×').click();
  const sheet = page.getByRole('dialog');
  const isRush = async () => ['Lunch Rush!', 'Rush over', 'Pick a trick of the trade'].includes((await sheet.getByRole('heading').first().textContent()) ?? '');
  for (let i = 0; i < 120; i++) {
    if (await sheet.isVisible()) {
      if (!(await isRush())) break;
      // Send a rush to the staff, so no played rush holds the clock.
      const away = sheet.getByRole('button', { name: /staff|Skip this one/ });
      await ((await away.count()) > 0 ? away.first() : sheet.getByRole('button').first()).click();
    }
    await page.clock.runFor(500);
  }
  await expect(sheet).toBeVisible();
  await expect(speed(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');
  const title = (await sheet.getByRole('heading').first().textContent()) ?? '';
  await sheet.getByRole('button').first().click();
  await expect(sheet.getByRole('button', { name: 'Carry on' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Carry on' }).click();
  // Another decision, such as a trick pick, may follow; the event itself is gone.
  await expect(page.getByRole('dialog', { name: title })).toHaveCount(0);
  while ((await sheet.count()) > 0) await sheet.first().getByRole('button').first().click();
  await expect(speed(page, '4×')).toHaveAttribute('aria-pressed', 'true');
});
