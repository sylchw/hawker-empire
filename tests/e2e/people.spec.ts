import { expect, test, type Page, type TestInfo } from '@playwright/test';

const MIN_TARGET = 44;

/** The panel scrolls on a phone, so its content is checked against the panel's width, not the screen's height. */
async function expectNoOverflow(page: Page) {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const panel = document.querySelector('.panel') as HTMLElement;
    const outside = [...document.querySelectorAll('#app *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const sideways = r.left < -0.5 || r.right > w + 0.5;
        const below = r.top < -0.5 || r.bottom > h + 0.5;
        return sideways || (below && !panel.contains(el));
      })
      .map((el) => `${el.tagName}.${el.className}`);
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, panelSide: panel.scrollWidth - panel.clientWidth, outside };
  });
  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth);
  expect(result.panelSide).toBeLessThanOrEqual(0);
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

test('people panel shows two candidates side by side and fits both sizes', async ({ page }, info) => {
  await page.goto('/?new');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'People' }).click();
  const panel = page.getByRole('main');
  await expect(panel.getByRole('heading', { name: 'People' })).toBeVisible();
  const cards = panel.locator('.candidate');
  await expect(cards).toHaveCount(2);
  const [a, b] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(b!.x).toBeGreaterThan(a!.x + a!.width - 1);
  await expect(panel.getByText('Stamina:').first()).toBeVisible();
  await expectNoOverflow(page);
  await expectTouchTargets(page);
  await screenshot(page, info, 'people-offer');
});

test('hiring shows the team with meters, and letting go brings the offer back', async ({ page }, info) => {
  await page.goto('/?new');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'People' }).click();
  const panel = page.getByRole('main');
  await panel.locator('.candidate').first().getByRole('button').click();
  await expect(panel.locator('.candidate')).toHaveCount(0);
  await expect(panel.getByRole('meter', { name: /^Tiredness: Fresh/ })).toHaveCount(2);
  await expect(panel.getByRole('meter', { name: /^Loyalty: /i })).toHaveCount(1);
  const member = panel.locator('.member');
  await expect(member.locator('.trait')).toHaveCount(1);
  for (const label of ['Cooking', 'Speed', 'Stamina', 'Loyalty']) await expect(member.locator('.trades')).toContainText(`${label}:`);
  await expectNoOverflow(page);
  await expectTouchTargets(page);
  await screenshot(page, info, 'people-team');
  await panel.getByRole('button', { name: 'Let go' }).click();
  await expect(panel.locator('.candidate')).toHaveCount(2);
});

test('training and family help sit on the People tab', async ({ page }) => {
  await page.goto('/?at=3');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'People' }).click();
  const panel = page.getByRole('main');
  await expect(panel).toContainText(/applied this time/);
  await panel.locator('.candidate').first().getByRole('button').click();
  await panel.getByRole('button', { name: /Train them/ }).click();
  await expect(panel).toContainText('Trained 1 of 2');
  await panel.getByRole('button', { name: /Ask family/ }).click();
  await expect(panel).toContainText('Family is helping at the stall.');
  await expectNoOverflow(page);
  await expectTouchTargets(page);
});
