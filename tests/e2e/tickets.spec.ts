import { expect, test, type Page } from '@playwright/test';

const MIN_TARGET = 44;

async function expectFits(page: Page) {
  const r = await page.evaluate((min) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const outside = [...document.querySelectorAll('#app *')]
      .filter((el) => {
        const b = el.getBoundingClientRect();
        const scrolls = el.parentElement?.closest('.panel') !== null;
        return b.width > 1 && b.height > 1 && (b.left < -0.5 || b.right > w + 0.5 || (!scrolls && (b.top < -0.5 || b.bottom > h + 0.5)));
      })
      .map((el) => `${el.tagName}.${el.className}`);
    const small = [...document.querySelectorAll('button')]
      .map((el) => ({ name: (el.textContent ?? '').trim(), b: el.getBoundingClientRect() }))
      .filter(({ b }) => b.width < min - 0.5 || b.height < min - 0.5)
      .map(({ name, b }) => `${name}: ${b.width}x${b.height}`);
    return { outside, small, over: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  }, MIN_TARGET);
  expect(r.over).toBe(false);
  expect(r.outside).toEqual([]);
  expect(r.small).toEqual([]);
}

test('the Stall tab shows three order chits and a Coming up line', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?new');
  const chits = page.getByRole('list', { name: 'Order tickets' });
  await expect(chits.getByRole('listitem')).toHaveCount(3);
  for (const chit of await chits.getByRole('listitem').all()) await expect(chit).toBeVisible();
  const coming = page.getByLabel('Coming up', { exact: true });
  await expect(coming).toBeVisible();
  await expect(coming).toContainText('Lunch Rush');
  await expect(coming).toContainText('Ticket:');
  await expect(page.getByRole('img', { name: 'Your stall' })).toBeVisible();
  await expectFits(page);
  const swap = page.getByRole('button', { name: /^Swap:/ }).first();
  await swap.scrollIntoViewIfNeeded();
  await expect(swap).toBeVisible();
  await expectFits(page);
  if (info.project.name.startsWith('chromium')) await page.screenshot({ path: `docs/screenshots/tickets-${info.project.name.replace('chromium-', '')}.png` });
});

test('a ticket can be swapped once a year', async ({ page }) => {
  await page.goto('/?new');
  const chits = page.getByRole('list', { name: 'Order tickets' });
  const before = await chits.innerText();
  await page.getByRole('button', { name: /^Swap: / }).nth(1).click();
  await expect(chits).not.toHaveText(before);
  await expect(page.getByText('Swap used this year.')).toBeVisible();
  await expectFits(page);
});
