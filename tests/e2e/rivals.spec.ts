import { expect, test, type Page } from '@playwright/test';

const speed = (page: Page, name: string) => page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name, exact: true });
const rival = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name });

async function playFor(page: Page, ms: number): Promise<void> {
  for (let t = 0; t < ms; t += 500) {
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) await sheet.getByRole('button').first().click();
    await page.clock.runFor(500);
  }
}

test('the Empire panel shows both rivals and Lucky Wok answers a price cut a month late', async ({ page }, info) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?new');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Empire' }).click();

  const wok = rival(page, 'Lucky Wok');
  const teo = rival(page, 'Uncle Teo');
  await expect(wok).toContainText('$3.06');
  await expect(wok).toContainText('watching what you charge');
  await expect(teo).toContainText('$3.96');
  await expect(teo).toContainText('cooks the same way every day');

  const cut = page.getByRole('button', { name: 'Cut price' });
  for (let i = 0; i < 4; i++) await cut.click();
  await expect(page.getByRole('region', { name: 'Your plate price' })).toContainText('$2.80');
  await expect(wok).toContainText('$3.06');

  await speed(page, '4×').click();
  await playFor(page, 7_000);
  await expect(wok).toContainText('$2.81');
  await expect(wok).toContainText('cut prices to $2.81 to match you');

  const size = page.viewportSize()!;
  for (const el of [wok, teo, cut, page.getByRole('button', { name: 'Raise price' })]) {
    const box = (await el.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
  }
  for (const button of [cut, page.getByRole('button', { name: 'Raise price' })]) {
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
  if (info.project.name.startsWith('chromium')) {
    await page.getByRole('main').evaluate((el) => (el.scrollTop = 0));
    await page.screenshot({ path: `docs/screenshots/empire-rivals-${info.project.name.replace('chromium-', '')}.png` });
  }
});
