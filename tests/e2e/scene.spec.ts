import { expect, test, type Page, type TestInfo } from '@playwright/test';

interface Stats {
  readonly drawn: number;
  readonly queue: number;
}

async function stats(page: Page): Promise<Stats> {
  return page.locator('.scene canvas').evaluate((c: HTMLCanvasElement) => {
    const ctx = c.getContext('2d');
    if (!ctx) return { drawn: 0, queue: 0 };
    const all = ctx.getImageData(0, 0, c.width, c.height).data;
    let drawn = 0;
    for (let i = 3; i < all.length; i += 4) if (all[i] !== 0) drawn++;
    // Queue strip: people are the only ink-coloured pixels below the counter.
    const y0 = 122;
    const strip = ctx.getImageData(0, y0, c.width, c.height - y0).data;
    let queue = 0;
    for (let i = 0; i < strip.length; i += 4) if (strip[i] === 0x2b && strip[i + 1] === 0x1f && strip[i + 2] === 0x2e) queue++;
    return { drawn, queue };
  });
}

async function shoot(page: Page, info: TestInfo, name: string) {
  if (!info.project.name.startsWith('chromium')) return;
  const kind = info.project.name.replace('chromium-', '');
  await page.screenshot({ path: `docs/screenshots/scene-${name}-${kind}.png` });
}

test('busy stall looks busier than a quiet one', async ({ page }, info) => {
  await page.goto('/?scene=quiet');
  const quietCanvas = page.locator('.scene canvas');
  await expect(quietCanvas).toHaveAttribute('data-cook', 'idle');
  const quietQueue = Number(await quietCanvas.getAttribute('data-queue'));
  await expect.poll(async () => (await stats(page)).drawn).toBeGreaterThan(1000);
  const quiet = await stats(page);
  await shoot(page, info, 'quiet');

  await page.goto('/?scene=busy');
  const busyCanvas = page.locator('.scene canvas');
  await expect(busyCanvas).toHaveAttribute('data-cook', 'cooking');
  const busyQueue = Number(await busyCanvas.getAttribute('data-queue'));
  await expect.poll(async () => (await stats(page)).drawn).toBeGreaterThan(1000);
  const busy = await stats(page);
  await shoot(page, info, 'busy');

  expect(quiet.drawn).toBeGreaterThan(1000);
  expect(busy.drawn).toBeGreaterThan(1000);
  expect(busyQueue).toBeGreaterThan(quietQueue + 2);
  expect(busy.queue).toBeGreaterThan(quiet.queue * 2 + 100);
});

test('over-capacity stall shows a tired cook', async ({ page }) => {
  await page.goto('/?scene=over');
  const canvas = page.locator('.scene canvas');
  await expect(canvas).toHaveAttribute('data-cook', 'tired');
  await expect.poll(async () => (await stats(page)).drawn).toBeGreaterThan(1000);
});

test('scene redraws without creating canvases', async ({ page }) => {
  await page.goto('/?scene=busy');
  const before = await page.evaluate(() => document.querySelectorAll('.scene canvas').length);
  await page.waitForTimeout(1500);
  const after = await page.evaluate(() => document.querySelectorAll('.scene canvas').length);
  expect(after).toBe(before);
});

async function stallPixels(page: import('@playwright/test').Page, url: string): Promise<string> {
  await page.goto(url);
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    const c = document.querySelector('.scene canvas') as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, Math.min(90, c.width), c.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 16) h = (h * 31 + d[i]! + d[i + 1]! * 3 + d[i + 2]! * 7) >>> 0;
    return String(h);
  });
}

test('a char kway teow stall has its own sign and plate, and a hire adds a second person', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const chicken = await stallPixels(page, '/?scene=quiet');
  const ckt = await stallPixels(page, '/?scene=quiet&dish=charKwayTeow');
  const helper = await stallPixels(page, '/?scene=quiet&helper');
  expect(ckt).not.toBe(chicken);
  expect(helper).not.toBe(chicken);
});
