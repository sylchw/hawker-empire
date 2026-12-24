import { expect, test, type Page } from '@playwright/test';

const book = (looks: Record<string, string>) =>
  JSON.stringify({ version: 2, pairingsFound: [], medals: [], photos: [], runsFinished: 3, pages: [], regulars: [], endings: ['steadyHand'], looks });

/** Pixels of the scene canvas, and the cash after one month at 4×. */
async function look(page: Page, looks: Record<string, string>) {
  await page.goto('/');
  await page.evaluate((b) => localStorage.setItem('he.scrapbook', b), book(looks));
  await page.clock.install();
  await page.goto('/?new');
  const pixels = await page.getByRole('img', { name: 'Your stall' }).evaluate((c) => {
    const el = c as HTMLCanvasElement;
    const data = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data;
    let h = 0;
    for (let i = 0; i < data.length; i++) h = (h * 31 + data[i]!) >>> 0;
    return h;
  });
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  await page.clock.runFor(6_000);
  const cash = await page.getByLabel('Business summary').textContent();
  return { pixels, cash };
}

test('an unlocked look changes the stall picture and no game number', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const plain = await look(page, {});
  const cat = await look(page, { cat: 'catBlack' });
  expect(cat.pixels).not.toBe(plain.pixels);
  expect(cat.cash).toBe(plain.cash);
});

test('the title shows how full the scrapbook is and the looks', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((b) => localStorage.setItem('he.scrapbook', b), book({}));
  await page.goto('/');
  const looks = page.getByRole('region', { name: 'Looks' });
  await expect(looks).toContainText(/Scrapbook \d+% full · 2 looks unlocked/);
  await looks.getByRole('button', { name: 'Ginger stall cat' }).click();
  await expect(looks.getByRole('button', { name: 'Ginger stall cat' })).toHaveAttribute('aria-pressed', 'true');
});
