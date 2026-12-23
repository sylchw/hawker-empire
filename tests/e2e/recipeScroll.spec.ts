import { expect, test, type Page } from '@playwright/test';

/** True when the whole element sits inside the viewport and is not covered at its centre. */
async function onScreen(page: Page, selector: string, nth: number): Promise<boolean> {
  return page.evaluate(
    ([sel, i]) => {
      const el = document.querySelectorAll(sel)[i as number] as HTMLElement | undefined;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight || r.height === 0) return false;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit !== null && (el === hit || el.contains(hit));
    },
    [selector, nth] as const,
  );
}

async function watchReveal(page: Page) {
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.recipe-taster-score').nth(i)).toBeVisible({ timeout: 5_000 });
    expect(await onScreen(page, '.recipe-taster-score', i), `taster ${i + 1}`).toBe(true);
  }
  await expect(page.locator('.recipe-total')).toBeVisible({ timeout: 5_000 });
  expect(await onScreen(page, '.recipe-total', 0), 'final score').toBe(true);
}

for (const size of [{ width: 360, height: 640 }, { width: 375, height: 812 }]) {
  test(`taster scores stay on screen at ${size.width} × ${size.height}, first tasting and refine`, async ({ page }, info) => {
    test.skip(!info.project.name.endsWith('phone'), 'phone projects only');
    await page.setViewportSize(size);
    await page.clock.install();
    await page.goto('/?new');
    await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: /Taste it/ }).click();
    await page.clock.runFor(100);
    await watchReveal(page);

    await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
    const refine = page.getByRole('button', { name: /Refine/ });
    for (let i = 0; i < 40 && !(await refine.isEnabled().catch(() => false)); i++) {
      const sheet = page.getByRole('dialog');
      if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
      await page.clock.runFor(500);
    }
    await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: 'Pause', exact: true }).click().catch(() => undefined);
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.locator('.panel').evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await refine.click();
    await page.clock.runFor(100);
    await watchReveal(page);
  });
}
