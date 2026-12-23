import { expect, test, type Page, type TestInfo } from '@playwright/test';

const MIN_TARGET = 44;

async function openMenu(page: Page) {
  await page.goto('/?new');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: 'Taste it', exact: false })).toBeVisible();
}

async function expectFits(page: Page) {
  const result = await page.evaluate((min) => {
    const w = window.innerWidth;
    const panel = document.querySelector('.panel');
    const sideways = [...document.querySelectorAll('#app *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 1 && (r.left < -0.5 || r.right > w + 0.5);
      })
      .map((el) => `${el.tagName}.${el.className}`);
    const small = [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"]')]
      .map((el) => ({ name: (el.textContent ?? '').trim(), r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0 && (r.width < min - 0.5 || r.height < min - 0.5))
      .map(({ name, r }) => `${name}: ${r.width}x${r.height}`);
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, panelWidth: panel ? panel.scrollWidth - panel.clientWidth : 0, sideways, small };
  }, MIN_TARGET);
  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth);
  expect(result.panelWidth).toBeLessThanOrEqual(0);
  expect(result.sideways).toEqual([]);
  expect(result.small).toEqual([]);
}

async function shot(page: Page, info: TestInfo, name: string) {
  if (!info.project.name.startsWith('chromium')) return;
  await page.screenshot({ path: `docs/screenshots/${name}-${info.project.name.replace('chromium-', '')}.png` });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('the Menu panel fits and has large targets before and after a tasting', async ({ page }, info) => {
  await page.clock.install();
  await openMenu(page);
  await expectFits(page);
  await shot(page, info, 'recipe-setup');
  await page.getByRole('button', { name: 'Taste it', exact: false }).click();
  await page.clock.runFor(2000);
  await expectFits(page);
  await shot(page, info, 'recipe-reveal');
  await page.clock.runFor(3000);
  await expect(page.getByRole('status').filter({ hasText: 'Dish score' })).toBeVisible();
  await expectFits(page);
  await shot(page, info, 'recipe-done');
});

test('tasters reveal one at a time, pause before the last, and finish inside five seconds', async ({ page }) => {
  await page.clock.install();
  await openMenu(page);
  await page.getByRole('button', { name: 'Taste it', exact: false }).click();
  const shown = page.locator('.recipe-taster[data-shown="true"]');
  const total = page.getByRole('status').filter({ hasText: 'Dish score' });
  await expect(shown).toHaveCount(0);
  await page.clock.runFor(700);
  await expect(shown).toHaveCount(1);
  await page.clock.runFor(1000);
  await expect(shown).toHaveCount(2);
  await page.clock.runFor(1000);
  await expect(shown).toHaveCount(2);
  await page.clock.runFor(900);
  await expect(shown).toHaveCount(3);
  await expect(total).toHaveCount(0);
  await page.clock.runFor(700);
  await expect(total).toBeVisible();
});

test('every taster names an area to change, and a tap skips the reveal', async ({ page }) => {
  await page.clock.install();
  await openMenu(page);
  await page.getByRole('button', { name: 'Taste it', exact: false }).click();
  await page.clock.runFor(100);
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Dish score' })).toBeVisible();
  const tasters = page.locator('.recipe-taster');
  await expect(tasters).toHaveCount(3);
  for (const t of await tasters.all()) await expect(t).toContainText(/Change: put (more|less) into (Technique|Ingredients|Speed|Value)|Keep the/);
});

test('a pairing found in one run is known in the next', async ({ page }) => {
  await page.clock.install();
  await openMenu(page);
  await expect(page.locator('.recipe-known')).toHaveCount(0);
  await page.getByRole('button', { name: 'Barley water' }).click();
  await page.getByRole('button', { name: 'Taste it', exact: false }).click();
  await page.clock.runFor(5000);
  await expect(page.locator('.recipe-pairing')).toContainText('Perfect pairing');

  await page.goto('/?new');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: /Barley water/ })).toContainText('Known pairing');
  await expect(page.locator('.recipe-known')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Braised egg/ })).not.toContainText('Known pairing');
});

test('refine opens next month, then the recipe can be launched', async ({ page }) => {
  await page.clock.install();
  await openMenu(page);
  await page.getByRole('button', { name: 'Taste it', exact: false }).click();
  await page.clock.runFor(5000);
  await expect(page.getByRole('button', { name: /^Refine/ })).toBeDisabled();
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  for (let i = 0; i < 12; i++) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: 'Pause', exact: true }).click();
  const sheet = page.getByRole('dialog');
  if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
  await page.getByRole('button', { name: /^Refine/ }).click();
  await page.clock.runFor(5000);
  await page.getByRole('button', { name: 'Launch this recipe' }).click();
  await expect(page.getByText(/On the menu: Chicken rice/)).toBeVisible();
});
