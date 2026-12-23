import { expect, test, type Page } from '@playwright/test';

const date = (page: Page) => page.getByLabel('Business summary').locator('div').first().locator('dd');
const speed = (page: Page, name: string) => page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

test('1x takes about 20 seconds per month', async ({ page }) => {
  await page.goto('/?new');
  await expect(date(page)).toHaveText('Jan 2015');
  await speed(page, '1×').click();
  await expect(speed(page, '1×')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(15_000);
  await expect(date(page)).toHaveText('Jan 2015');
  await page.clock.runFor(5_500);
  await expect(date(page)).toHaveText('Feb 2015');
});

test('the clock does not run until a speed is picked', async ({ page }) => {
  await page.goto('/?new');
  await page.clock.runFor(60_000);
  await expect(date(page)).toHaveText('Jan 2015');
});

test('4x takes about 5 seconds per month', async ({ page }) => {
  await page.goto('/?new');
  await speed(page, '4×').click();
  await page.clock.runFor(4_500);
  await expect(date(page)).toHaveText('Jan 2015');
  await page.clock.runFor(1_000);
  await expect(date(page)).toHaveText('Feb 2015');
});

test('pause stops the month timer', async ({ page }) => {
  await page.goto('/?new');
  await speed(page, '1×').click();
  await page.clock.runFor(10_000);
  await speed(page, 'Pause').click();
  await expect(speed(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(60_000);
  await expect(date(page)).toHaveText('Jan 2015');
  await speed(page, '1×').click();
  await page.clock.runFor(10_500);
  await expect(date(page)).toHaveText('Feb 2015');
});

test('keyboard shortcuts pick the speed', async ({ page }) => {
  await page.goto('/?new');
  await page.clock.runFor(100);
  await page.keyboard.press('3');
  await expect(speed(page, '4×')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  await expect(speed(page, '2×')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(speed(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(speed(page, '2×')).toHaveAttribute('aria-pressed', 'true');
});

test('a decision pauses the clock and answering resumes the same speed', async ({ page }) => {
  await page.goto('/?new&sheet=later');
  await speed(page, '4×').click();
  await page.clock.runFor(2_000);
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Supplies' }).click();
  await page.getByRole('button', { name: 'Open demo decision' }).click({ force: true });
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(date(page)).toHaveText('Jan 2015');
  await dialog.getByRole('button').first().click();
  await expect(dialog).toBeHidden();
  await expect(speed(page, '4×')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(3_500);
  await expect(date(page)).toHaveText('Feb 2015');
});

test('two queued decisions are shown one after the other', async ({ page }) => {
  await page.goto('/?sheet=demo2');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading')).toHaveText('A supplier wants more money');
  await dialog.getByRole('button').first().click();
  await expect(dialog.getByRole('heading')).toHaveText('The landlord knocks');
  await page.clock.runFor(60_000);
  await expect(date(page)).toHaveText('Jan 2015');
  await dialog.getByRole('button').first().click();
  await expect(dialog).toBeHidden();
});
