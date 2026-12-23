import { expect, test, type Locator, type Page } from '@playwright/test';

const URL = '/?effects=test';
const FULL = { tick: 350, small: 600, medium: 3000, big: 5000, tally: 2000, banner: 1200 } as const;
type Kind = keyof typeof FULL;

const layer = (page: Page) => page.getByTestId('fx-layer');
const trigger = (page: Page, kind: Kind | 'sheet'): Locator => page.locator(`[data-fx="${kind}"]`);
const attr = async (page: Page, name: string) => Number((await layer(page).getAttribute(name)) ?? '0');

async function tapAway(page: Page) {
  const size = page.viewportSize()!;
  await page.mouse.click(size.width - 3, size.height - 3);
}

test.describe('sizes', () => {
  for (const kind of ['tick', 'small', 'medium', 'big', 'tally', 'banner'] as const) {
    test(`${kind} triggers from the test page`, async ({ page }) => {
      await page.goto(URL);
      await trigger(page, kind).click();
      await expect(layer(page)).toHaveAttribute('data-played', new RegExp(`(^|,)${kind}($|,)`));
      if (kind === 'tick') await expect.poll(() => attr(page, 'data-particles-max')).toBeGreaterThan(0);
      else await expect(layer(page)).toHaveAttribute('data-active', kind);
      if (kind === 'small') await expect(page.locator('.fx-stamp')).toBeVisible();
      if (kind === 'tally') {
        await expect(page.locator('.fx-rows')).toContainText('Plates');
        await expect(page.locator('.fx-rows')).toContainText('Profit');
        await expect(page.locator('.fx-stamp')).toBeVisible({ timeout: 2500 });
      }
      if (kind === 'banner') await expect(page.locator('.fx-banner')).toBeVisible();
    });
  }

  test('a medium effect shakes by at most 3 px and drops confetti; a big one stays under 60 particles and 3 flashes a second', async ({ page }) => {
    await page.goto(URL);
    await trigger(page, 'medium').click();
    await expect.poll(() => attr(page, 'data-confetti-max'), { timeout: 4000 }).toBeGreaterThan(0);
    await expect(layer(page)).toHaveAttribute('data-active', '', { timeout: 4000 });
    expect(await attr(page, 'data-shake-max')).toBeGreaterThan(0);
    expect(await attr(page, 'data-shake-max')).toBeLessThanOrEqual(3);
    await trigger(page, 'big').click();
    await expect(layer(page)).toHaveAttribute('data-active', 'big');
    for (let i = 0; i < 25; i++) {
      expect(await attr(page, 'data-particles')).toBeLessThanOrEqual(60);
      await page.waitForTimeout(200);
    }
    await expect(layer(page)).toHaveAttribute('data-active', '', { timeout: 3000 });
    expect(await attr(page, 'data-particles-max')).toBeGreaterThan(10);
    expect(await attr(page, 'data-particles-max')).toBeLessThanOrEqual(60);
    expect(await attr(page, 'data-flash-peak')).toBeLessThanOrEqual(3);
    expect(await attr(page, 'data-shake-max')).toBeLessThanOrEqual(3);
  });
});

test.describe('skipping', () => {
  for (const kind of ['small', 'medium', 'big', 'tally', 'banner'] as const) {
    test(`a tap skips ${kind} long before it would end`, async ({ page }) => {
      await page.goto(URL);
      await trigger(page, kind).click();
      await expect(layer(page)).toHaveAttribute('data-active', kind);
      const t0 = Date.now();
      await tapAway(page);
      await expect(layer(page)).toHaveAttribute('data-active', '', { timeout: 400 });
      expect(Date.now() - t0).toBeLessThan(FULL[kind] * 0.6);
      await expect(page.locator('.fx-card')).toBeHidden();
      await expect(page.locator('.fx-dim')).toBeHidden();
      await expect(page.locator('.fx-stamp')).toBeHidden();
      await expect.poll(() => attr(page, 'data-particles'), { timeout: 600 }).toBe(0);
    });
  }

  test('a skip lets the next waiting effect play', async ({ page }) => {
    await page.goto(URL);
    await trigger(page, 'big').click();
    await trigger(page, 'small').dispatchEvent('click');
    await expect(layer(page)).toHaveAttribute('data-active', 'big');
    await tapAway(page);
    await expect(layer(page)).toHaveAttribute('data-active', 'small');
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const kind of ['medium', 'big'] as const) {
    test(`${kind} shows a stamp and a colour change, with no confetti or shake`, async ({ page }) => {
      await page.goto(URL);
      await trigger(page, kind).click();
      await expect(page.locator('.fx-stamp')).toBeVisible({ timeout: 3000 });
      await expect(page.locator('.fx-dim')).toBeVisible();
      await expect(page.locator('.fx-dim')).toHaveAttribute('data-mode', 'tint');
      await page.waitForTimeout(500);
      expect(await attr(page, 'data-confetti-max')).toBe(0);
      expect(await attr(page, 'data-particles-max')).toBe(0);
      expect(await attr(page, 'data-shake-max')).toBe(0);
      expect(await page.locator('.scene-block').evaluate((el) => (el as HTMLElement).style.transform)).toBe('');
    });
  }

  test('ticks are skipped', async ({ page }) => {
    await page.goto(URL);
    await trigger(page, 'tick').click();
    await page.waitForTimeout(500);
    expect(await attr(page, 'data-particles-max')).toBe(0);
  });
});

test.describe('effects off', () => {
  test('nothing is shown, and the choice is remembered', async ({ page }) => {
    await page.goto(URL);
    const toggle = page.getByRole('button', { name: 'Effects', exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    for (const kind of ['tick', 'small', 'medium', 'big', 'tally', 'banner'] as const) await trigger(page, kind).click();
    await page.waitForTimeout(600);
    await expect(layer(page)).toHaveAttribute('data-active', '');
    await expect(layer(page)).toHaveAttribute('data-played', '');
    await expect(page.locator('.fx-card')).toBeHidden();
    await expect(page.locator('.fx-dim')).toBeHidden();
    await expect(page.locator('.fx-stamp')).toBeHidden();
    expect(await attr(page, 'data-particles-max')).toBe(0);
    const saved = await page.evaluate(() => localStorage.getItem('hawker-empire.effects'));
    expect(JSON.parse(saved ?? '{}')).toMatchObject({ effects: false });
    await page.reload();
    await expect(page.getByRole('button', { name: 'Effects', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await trigger(page, 'big').click();
    await page.waitForTimeout(400);
    await expect(layer(page)).toHaveAttribute('data-played', '');
  });

  test('turning effects back on works and the sound switch is saved separately in the same key', async ({ page }) => {
    await page.goto(URL);
    await page.getByRole('button', { name: 'Sound', exact: true }).click();
    const saved = await page.evaluate(() => localStorage.getItem('hawker-empire.effects'));
    expect(JSON.parse(saved ?? '{}')).toMatchObject({ effects: true, sound: false });
    await trigger(page, 'small').click();
    await expect(layer(page)).toHaveAttribute('data-active', 'small');
  });
});

test('effects never cover the decision sheet choices', async ({ page }) => {
  await page.goto(URL);
  await trigger(page, 'sheet').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await trigger(page, 'big').dispatchEvent('click');
  await expect(layer(page)).toHaveAttribute('data-active', 'big');
  await page.waitForTimeout(400);
  const covered = await page.evaluate(() =>
    [...document.querySelectorAll('.sheet button')].filter((b) => {
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !b.contains(top);
    }).length,
  );
  expect(covered).toBe(0);
  await page.getByRole('dialog').getByRole('button').first().click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('the game screen has the switches and a month end plays the tally', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new');
  await expect(page.getByRole('button', { name: 'Effects', exact: true })).toBeVisible();
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '1×', exact: true }).click();
  for (let i = 0; i < 70; i++) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
    if ((await layer(page).getAttribute('data-played'))?.includes('tally')) break;
  }
  await expect(layer(page)).toHaveAttribute('data-played', /tally/);
});

test('a medium reward holds the clock until it finishes or is skipped', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new');
  const date = page.getByLabel('Business summary').locator('div').first().locator('dd');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  const sheet = page.getByRole('dialog');
  for (let i = 0; i < 80 && !(await sheet.isVisible()); i++) await page.clock.runFor(500);
  await sheet.getByRole('button').first().click();
  const held = await date.textContent();
  await page.clock.runFor(1_000);
  await expect(date).toHaveText(held ?? '');
});
