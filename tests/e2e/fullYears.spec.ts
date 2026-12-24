import { expect, test, type Page } from '@playwright/test';

const one = (page: Page) => page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true });

async function runUntil(page: Page, name: RegExp) {
  const card = page.getByRole('dialog', { name });
  for (let i = 0; i < 300 && !(await card.isVisible()); i++) {
    const other = page.getByRole('dialog').filter({ hasNotText: 'Play again' });
    if ((await other.count()) > 0) await other.first().getByRole('button').last().click();
    await page.clock.runFor(1000);
  }
  return card;
}

test('two years in, the run offers Keep playing first and goes on', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/?at=23');
  await one(page).click();
  const card = await runUntil(page, /Two years at the stall/);
  await expect(card).toBeVisible();
  await expect(card.getByRole('button').first()).toHaveText('Keep playing');
  await expect(card.getByRole('button', { name: 'Keep playing' })).toBeFocused();
  await card.getByRole('button', { name: 'Keep playing' }).click();
  await expect(card).toBeHidden();
  const date = page.getByRole('definition').first();
  for (let i = 0; i < 60 && (await date.textContent()) !== 'Feb 2017'; i++) {
    const sheet = page.getByRole('dialog');
    if ((await sheet.count()) > 0) {
      await expect(sheet.first()).not.toContainText('Two years at the stall');
      await sheet.first().getByRole('button').last().click();
    } else if ((await one(page).getAttribute('aria-pressed')) !== 'true') await one(page).click();
    await page.clock.runFor(1000);
  }
  await expect(date).toHaveText('Feb 2017');
});

test('December 2026 ends the run with the ending card', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/?at=143');
  await one(page).click();
  const card = await runUntil(page, /The end of 2026|The stall has closed/);
  await expect(card).toBeVisible();
  await expect(card).toContainText('The end of 2026');
  const legacy = card.getByRole('region', { name: 'Legacy' });
  await expect(legacy).toContainText(/Legacy score: \d+ of 1,000/);
  await expect(legacy.getByRole('heading')).toHaveText(/Neighbourhood Legend|Steady Hand|Heritage Keeper|Star Chaser|Franchise King/);
  await expect(card).toContainText(/short of/);
  await expect(card.getByRole('button')).toHaveCount(1);
  await expect(card.getByRole('button', { name: 'Play again' })).toBeVisible();
});
