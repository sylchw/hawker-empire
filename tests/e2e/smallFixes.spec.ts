import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name, exact: true });

test('(a) at 4× the month-end banner shows no rows of zeros', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  const layer = page.getByTestId('fx-layer');
  for (let i = 0; i < 80 && (await layer.getAttribute('data-active')) !== 'banner'; i++) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').last().click();
    await page.clock.runFor(100);
  }
  await expect(layer).toHaveAttribute('data-active', 'banner');
  await expect(layer.locator('.fx-rows')).toBeHidden();
});

test('(b) the FX and Sound buttons do not cover the recipe controls', async ({ page }) => {
  await page.goto('/?new');
  await nav(page, 'Menu').click();
  await expect(page.getByRole('button', { name: 'Effects' })).toBeHidden();
  const panel = page.locator('.panel');
  for (const top of [0, 150, 300, 600]) {
    await panel.evaluate((el, t) => el.scrollTo({ top: t }), top);
    const covered = await page.evaluate(() =>
      [...document.querySelectorAll('.recipe-step')].some((b) => {
        const r = b.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit !== null && hit !== b && !b.contains(hit) && hit.closest('.fx-toggles') !== null;
      }),
    );
    expect(covered).toBe(false);
  }
});

test('(c) changing tabs keeps an unfinished recipe split and side', async ({ page }) => {
  await page.goto('/?new');
  await nav(page, 'Menu').click();
  await page.getByRole('button', { name: 'Less Value' }).click();
  await page.getByRole('button', { name: 'More Technique' }).click();
  const tech = await page.getByLabel('Technique points').textContent();
  const sideButton = page.getByRole('button', { name: /^Barley water/ });
  await sideButton.click();
  await nav(page, 'People').click();
  await nav(page, 'Menu').click();
  await expect(page.getByLabel('Technique points')).toHaveText(tech!);
  await expect(page.getByRole('button', { name: /^Barley water/ })).toHaveAttribute('aria-pressed', 'true');
});

test('(d) Supplies shows the suppliers and has no developer button', async ({ page }) => {
  await page.goto('/?new');
  await nav(page, 'Supplies').click();
  await expect(page.getByRole('region', { name: 'Wholesaler' })).toContainText('Main supplier');
  await expect(page.getByRole('button', { name: 'Open demo decision' })).toHaveCount(0);
  await page.goto('/?new&sheet=demo');
  await expect(page.getByRole('dialog')).toBeVisible();
});
