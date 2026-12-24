import { expect, test, type Page, type TestInfo } from '@playwright/test';

const MIN_TARGET = 44;

async function expectNoOverflow(page: Page) {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const outside = [...document.querySelectorAll('#app *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const clipped = r.width <= 1 && r.height <= 1;
        const sideways = r.left < -0.5 || r.right > w + 0.5;
        // Content inside the scrolling panel may sit below the fold; the panel box itself may not.
        const scrolls = el.parentElement?.closest('.panel') !== null;
        return !clipped && (sideways || (!scrolls && (r.top < -0.5 || r.bottom > h + 0.5)));
      })
      .map((el) => `${el.tagName}.${el.className}`);
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, outside };
  });
  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth);
  expect(result.outside).toEqual([]);
}

async function expectTouchTargets(page: Page) {
  const small = await page.evaluate((min) => {
    return [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"]')]
      .map((el) => ({ name: (el.textContent ?? '').trim(), r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0 && (r.width < min - 0.5 || r.height < min - 0.5))
      .map(({ name, r }) => `${name}: ${r.width}x${r.height}`);
  }, MIN_TARGET);
  expect(small).toEqual([]);
}

async function screenshot(page: Page, info: TestInfo, prefix: string) {
  if (!info.project.name.startsWith('chromium')) return;
  const kind = info.project.name.replace('chromium-', '');
  await page.screenshot({ path: `docs/screenshots/${prefix}-${kind}.png` });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('shell fits the viewport with large touch targets', async ({ page }, info) => {
  await page.goto('/?new');
  await expect(page.getByRole('heading', { name: 'Hawker Empire' })).toBeAttached();
  await expect(page.getByRole('navigation', { name: 'Screens' }).getByRole('button')).toHaveCount(5);
  await expectNoOverflow(page);
  await expectTouchTargets(page);
  await screenshot(page, info, 'shell');
});

test('scene scales by whole numbers', async ({ page }) => {
  await page.goto('/?new');
  const ratio = await page.locator('.scene canvas').evaluate((c: HTMLCanvasElement) => {
    const r = c.getBoundingClientRect();
    return { x: r.width / c.width, y: r.height / c.height };
  });
  expect(Number.isInteger(ratio.x)).toBe(true);
  expect(ratio.y).toBe(ratio.x);
});

test('decision sheet traps focus and cannot be dismissed by accident', async ({ page, browserName }, info) => {
  await page.goto('/?sheet=demo');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog.getByRole('button')).toHaveCount(2);
  await expect(dialog.getByRole('button').first()).toBeFocused();
  await expectNoOverflow(page);
  await expectTouchTargets(page);
  await screenshot(page, info, 'shell-sheet');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  // WebKit does not Tab to buttons by default (macOS Safari setting).
  if (browserName !== 'webkit') {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button').first()).toBeFocused();
  }

  await dialog.getByRole('button').nth(1).click();
  await expect(dialog).toBeHidden();
});

test('dev button opens the sheet', async ({ page }) => {
  await page.goto('/?new&sheet=later');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Supplies' }).click();
  await page.getByRole('button', { name: 'Open demo decision' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
