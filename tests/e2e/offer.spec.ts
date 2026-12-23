import { expect, test, type Page, type TestInfo } from '@playwright/test';

const MIN_TARGET = 44;

async function expectFits(page: Page) {
  const r = await page.evaluate((min) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const outside = [...document.querySelectorAll('#app *')]
      .filter((el) => {
        const b = el.getBoundingClientRect();
        const scrolls = el.parentElement?.closest('.panel') !== null;
        return b.width > 1 && b.height > 1 && (b.left < -0.5 || b.right > w + 0.5 || (!scrolls && (b.top < -0.5 || b.bottom > h + 0.5)));
      })
      .map((el) => `${el.tagName}.${el.className}`);
    const small = [...document.querySelectorAll('button')]
      .map((el) => ({ name: (el.textContent ?? '').trim(), b: el.getBoundingClientRect() }))
      .filter(({ b }) => b.width > 0 && b.height > 0 && (b.width < min - 0.5 || b.height < min - 0.5))
      .map(({ name, b }) => `${name}: ${b.width}x${b.height}`);
    return { outside, small, over: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  }, MIN_TARGET);
  expect(r.over).toBe(false);
  expect(r.outside).toEqual([]);
  expect(r.small).toEqual([]);
}

async function screenshot(page: Page, info: TestInfo) {
  if (info.project.name.startsWith('chromium')) await page.screenshot({ path: `docs/screenshots/stall-panel-${info.project.name.replace('chromium-', '')}.png` });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('the stall panel sets price, portion and ingredients', async ({ page }, info) => {
  await page.goto('/?new');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  const panel = page.getByRole('main');
  await expect(panel.getByText('Going rate $3.60')).toBeVisible();
  await expect(panel.getByRole('status').first()).toHaveText('$3.60');
  await panel.getByRole('button', { name: 'Raise the price by 10 cents' }).click();
  await expect(panel.getByRole('status').first()).toHaveText('$3.70');
  await panel.getByRole('button', { name: 'Lower the price by 10 cents' }).click();
  await panel.getByRole('button', { name: 'Lower the price by 10 cents' }).click();
  await expect(panel.getByRole('status').first()).toHaveText('$3.50');

  await panel.getByRole('button', { name: 'Large', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Large', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByText('Large portions: +29c a plate, estate customers love it')).toBeVisible();
  await panel.getByRole('button', { name: 'Budget', exact: true }).click();
  await expect(panel.getByText(/^Budget ingredients: -\d+c a plate, estate customers/)).toBeVisible();
  await expectFits(page);
  await screenshot(page, info);
});
