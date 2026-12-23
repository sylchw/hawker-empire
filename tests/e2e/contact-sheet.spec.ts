import { expect, test } from '@playwright/test';

const sprites = ['hawker-cook', 'chicken-rice-stall', 'chicken-rice'];

test('contact sheet shows every sprite with drawn pixels', async ({ page }) => {
  await page.goto('/contact.html');
  for (const name of sprites) {
    const fig = page.locator(`figure[data-sprite="${name}"]`);
    await expect(fig).toBeVisible();
    const canvas = fig.locator('canvas').first();
    await expect(canvas).toBeVisible();
    const opaque = await canvas.evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      if (d) for (let i = 3; i < d.length; i += 4) if (d[i] !== 0) n++;
      return n;
    });
    expect(opaque).toBeGreaterThan(20);
  }
});
