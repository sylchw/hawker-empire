import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('a rush offer pauses the game and staff can handle it', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  const offer = page.getByRole('dialog', { name: 'Lunch Rush!' });
  for (let i = 0; i < 200 && !(await offer.isVisible()); i++) {
    const other = page.getByRole('dialog');
    if (await other.isVisible()) await other.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
  await expect(offer).toBeVisible();
  await offer.getByRole('button', { name: 'Let the staff handle it' }).click();
  await expect(page.getByRole('dialog', { name: 'Rush over' })).toContainText('Your staff handled the rush');
});

test('eight taps a second on a phone-sized screen loses none', async ({ page }, info) => {
  test.skip(!info.project.name.endsWith('phone'), 'phone projects only');
  await page.goto('/?new&rush=normal');
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush.getByRole('status')).toHaveText('', { timeout: 5_000 });
  const plates = rush.locator('.rush-plate');
  await expect(plates).toHaveCount(3);
  const boxes = await Promise.all([0, 1, 2].map((i) => plates.nth(i).boundingBox()));
  for (const b of boxes) expect(b!.height).toBeGreaterThanOrEqual(88);
  const sent = 40;
  await page.evaluate(
    async ({ n, centres }) => {
      for (let i = 0; i < n; i++) {
        const [x, y] = centres[i % centres.length]!;
        const el = document.elementFromPoint(x, y)!;
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: i + 1, pointerType: 'touch' }));
        await new Promise((r) => setTimeout(r, 125));
      }
    },
    { n: sent, centres: boxes.map((b) => [b!.x + b!.width / 2, b!.y + b!.height / 2] as [number, number]) },
  );
  await expect(rush).toHaveAttribute('data-taps', String(sent));
  if (info.project.name.startsWith('chromium')) await page.screenshot({ path: 'docs/screenshots/rush-phone.png' });
});

test('keys 1, 2 and 3 tap the plates on a computer', async ({ page }, info) => {
  test.skip(!info.project.name.endsWith('desktop'), 'desktop projects only');
  await page.goto('/?new&rush=normal');
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush.getByRole('status')).toHaveText('', { timeout: 5_000 });
  for (const k of ['1', '2', '3', '1']) {
    await page.keyboard.press(k);
    await page.waitForTimeout(120);
  }
  await expect(rush).toHaveAttribute('data-taps', '4');
});
