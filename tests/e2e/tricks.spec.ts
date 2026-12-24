import { expect, test, type Page, type TestInfo } from '@playwright/test';

const MIN_TARGET = 44;
const speed = (page: Page, name: string) => page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name, exact: true });

async function expectFits(page: Page) {
  const result = await page.evaluate((min) => {
    const w = window.innerWidth;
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
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, sideways, small };
  }, MIN_TARGET);
  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth);
  expect(result.sideways).toEqual([]);
  expect(result.small).toEqual([]);
}

async function shot(page: Page, info: TestInfo, name: string) {
  if (!info.project.name.startsWith('chromium')) return;
  await page.screenshot({ path: `docs/screenshots/${name}-${info.project.name.replace('chromium-', '')}.png` });
}

test('a pick sheet offers three tricks and the pick shows in the owned list', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/?new');
  await speed(page, '4×').click();
  const sheet = page.getByRole('dialog');
  const title = sheet.getByRole('heading', { name: 'Pick a trick of the trade' });
  for (let i = 0; i < 400; i++) {
    if (await sheet.isVisible()) {
      if (await title.isVisible()) break;
      await sheet.getByRole('button').first().click();
    }
    await page.clock.runFor(500);
  }
  await expect(title).toBeVisible();
  await expect(speed(page, 'Pause')).toHaveAttribute('aria-pressed', 'true');
  const buttons = sheet.getByRole('button');
  await expect(buttons).toHaveCount(4);
  await expect(buttons.first()).toContainText('New trick');
  await expect(buttons.first()).toContainText(/\d/);
  await expectFits(page);
  for (const b of await buttons.all()) expect(await b.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  expect(await sheet.locator('.sheet-choices').evaluate((el) => getComputedStyle(el).flexDirection)).toBe('column');
  await shot(page, info, 'tricks-pick');
  const picked = ((await buttons.first().locator('.choice-name').textContent()) ?? '').split(' · ')[0]!;
  await buttons.first().click();
  await expect(sheet).toBeHidden();
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
  const owned = page.getByRole('region', { name: 'Tricks of the trade' });
  await expect(owned.getByRole('listitem')).toHaveCount(1);
  await expect(owned.getByRole('listitem').first()).toContainText(picked);
  await expect(owned.getByRole('listitem').first()).toContainText('Level 1 of 3');
  await expectFits(page);
  await shot(page, info, 'tricks-owned');
});
