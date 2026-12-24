import { expect, test, type Page } from '@playwright/test';

const speed = (page: Page, name: string) => page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name, exact: true });

/** Answers whatever is on screen with its safe default. Returns true if it handled something. */
async function answerAnything(page: Page): Promise<boolean> {
  const bid = page.getByRole('dialog', { name: 'Bid for a stall' });
  if (await bid.isVisible()) {
    for (const name of ['Show all', 'Open my stall', 'Bid somewhere else', 'Place sealed bid']) {
      const b = bid.getByRole('button', { name });
      if (await b.isVisible()) {
        if (name === 'Place sealed bid') for (let i = 0; i < 6; i++) await bid.getByRole('button', { name: 'Bid $50 more' }).click();
        await b.click();
        return true;
      }
    }
    const close = bid.getByRole('button', { name: 'Not now' });
    if (await close.isVisible()) await close.click();
    return true;
  }
  const summary = page.getByRole('dialog', { name: /Two years at the stall|The stall has closed/ });
  if (await summary.isVisible()) return false;
  const sheet = page.getByRole('dialog').first();
  if (await sheet.isVisible()) {
    await sheet.getByRole('button').first().click();
    return true;
  }
  return false;
}

test('title to summary: first coin, first dish score, and a full 24-month run', async ({ page }, info) => {
  test.setTimeout(240_000);
  await page.clock.install();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Hawker Empire', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /1997 The Bid/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /1965 Pushcart/ })).toBeDisabled();
  await page.getByRole('button', { name: /2015 Going Viral/ }).click();
  await page.getByRole('button', { name: /Chicken rice/ }).click();
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true }).click();
  let elapsed = 0;

  const fx = page.getByTestId('fx-layer');
  while (elapsed <= 20_000 && (await fx.getAttribute('data-active')) !== 'tick') {
    await page.clock.runFor(250);
    elapsed += 250;
  }
  expect(elapsed).toBeLessThanOrEqual(20_000);

  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: /Taste it/ }).click();
  const score = page.getByText(/Dish score/);
  while (elapsed <= 90_000 && !(await score.isVisible())) {
    await page.clock.runFor(250);
    elapsed += 250;
  }
  expect(elapsed).toBeLessThanOrEqual(90_000);

  const launch = page.getByRole('button', { name: 'Launch this recipe' });
  if (await launch.isVisible()) await launch.click();
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Stall' }).click();
  await speed(page, '4×').click();

  const summary = page.getByRole('dialog', { name: /Two years at the stall|The stall has closed/ });
  for (let i = 0; i < 1500 && !(await summary.isVisible()); i++) {
    if (!(await answerAnything(page)) && (await speed(page, '4×').getAttribute('aria-pressed')) !== 'true' && !(await page.locator('[inert]').count())) {
      await speed(page, '4×').click();
    }
    await page.clock.runFor(1_000);
  }
  await expect(summary).toBeVisible();
  if (info.project.name.startsWith('chromium')) await page.screenshot({ path: `docs/screenshots/summary-${info.project.name.replace('chromium-', '')}.png` });
  await summary.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByRole('heading', { name: 'Hawker Empire', level: 1 })).toBeVisible();
});
