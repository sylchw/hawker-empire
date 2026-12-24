import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('a rush offer puts playing first, and without staff the other choice is a skip', async ({ page }) => {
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
  const buttons = offer.getByRole('button');
  await expect(buttons.first()).toHaveText('Serve them myself');
  await expect(buttons.first()).toBeFocused();
  await expect(buttons.last()).toHaveText('Skip this one');
  await buttons.last().click();
  await expect(page.getByRole('dialog', { name: 'Rush over' })).toContainText('You skipped this rush');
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

async function tapTiming(page: import('@playwright/test').Page): Promise<number[]> {
  return page.evaluate(async () => {
    const root = document.querySelector('.rush') as HTMLElement;
    const plates = [...root.querySelectorAll('.rush-plate')] as HTMLElement[];
    const out: number[] = [];
    for (let i = 0; i < 6; i++) {
      const before = root.dataset.feedback;
      const t0 = performance.now();
      const done = new Promise<number>((resolve) => {
        const mo = new MutationObserver(() => {
          if (root.dataset.feedback !== before) {
            mo.disconnect();
            resolve(performance.now() - t0);
          }
        });
        mo.observe(root, { attributes: true });
      });
      const b = plates[i % plates.length]!.getBoundingClientRect();
      plates[i % plates.length]!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: b.x + 5, clientY: b.y + 5, pointerId: i + 1 }));
      out.push(await done);
      await new Promise((r) => setTimeout(r, 150));
    }
    return out;
  });
}

async function startRush(page: import('@playwright/test').Page, settings?: { effects: boolean; sound: boolean }) {
  await page.goto('/?new');
  if (settings) await page.evaluate((s) => localStorage.setItem('hawker-empire.effects', JSON.stringify(s)), settings);
  await page.goto('/?new&rush=normal');
  await expect(page.getByRole('dialog', { name: 'Lunch Rush' }).getByRole('status')).toHaveText('', { timeout: 5_000 });
}

test('every tap gets a sight and sound response within 100 ms', async ({ page }) => {
  await startRush(page);
  const ms = await tapTiming(page);
  for (const t of ms) expect(t).toBeLessThan(100);
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush).toHaveAttribute('data-sound', /^(coin-\d+|wrong|locked)$/);
  await expect(rush.locator('.rush-customer')).toHaveCount(1, { timeout: 1_000 }).catch(() => undefined);
  expect(await rush.locator('.rush-customer').count()).toBeGreaterThan(0);
});

test('FX off hides the pops, Sound off stays silent, reduced motion calms the rush', async ({ page }) => {
  await startRush(page, { effects: false, sound: false });
  await tapTiming(page);
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush).toHaveAttribute('data-sound', '');
  await expect(rush.locator('.rush-pop')).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startRush(page, { effects: true, sound: true });
  await expect(page.locator('.rush')).toHaveClass(/rush-calm/);
});

test('Last Orders rings once and shows its banner', async ({ page }) => {
  await page.clock.install();
  await startRush(page);
  await page.clock.runFor(16_000);
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush.getByRole('status')).toHaveText(/Last orders/);
  await expect(rush).toHaveAttribute('data-sound', 'bell');
});

test('a rush that serves nobody ends in one plain line, with no celebration and no $0', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new&rush=normal');
  await page.clock.runFor(24_000);
  const result = page.getByRole('dialog', { name: 'Rush over' });
  await expect(result).toBeVisible();
  await expect(result.locator('p')).toHaveCount(1);
  await expect(result).toContainText('Nobody was served');
  await expect(result).not.toContainText('$0');
  await expect(page.getByTestId('fx-layer')).not.toHaveAttribute('data-active', /medium|big/);
});

test('a special customer shows by name in the queue', async ({ page }) => {
  await page.goto('/?new&rush=normal');
  const rush = page.getByRole('dialog', { name: 'Lunch Rush' });
  await expect(rush.getByRole('status')).toHaveText('', { timeout: 5_000 });
  const front = rush.locator('.rush-front');
  const special = rush.locator('.rush-special');
  for (let i = 0; i < 60 && !(await special.isVisible()); i++) {
    const plate = Number(await front.getAttribute('data-plate'));
    await rush.locator('.rush-plate').nth(plate).click();
  }
  await expect(special).toBeVisible();
  await expect(special).toHaveText(/Fussy Uncle|Tourist|Food Writer/);
});
