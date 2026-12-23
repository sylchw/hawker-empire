import { expect, test } from '@playwright/test';
import { runFixedGames, type FixedResult } from '../determinism/fixedGames';
import { DETERMINISM_BUNDLE } from './global-setup';

test('ten fixed games match Node exactly', async ({ page }) => {
  const expected = runFixedGames();
  await page.goto('/?new');
  await page.addScriptTag({ path: DETERMINISM_BUNDLE });
  const actual = await page.evaluate(() => (globalThis as unknown as { hawkerDeterminism: () => FixedResult[] }).hawkerDeterminism());
  expect(actual).toHaveLength(10);
  expect(actual).toEqual(expected);
});
