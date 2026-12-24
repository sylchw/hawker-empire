import { expect, test } from '@playwright/test';

test('cash below zero is loud, stays readable during effects, and counts down to closing', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?new&broke');
  const alert = page.getByRole('alert');
  await expect(alert).toHaveText('Closes in 4 months unless cash is above zero');
  await expect(page.getByLabel('Business summary')).toContainText('in debt');
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  let checkedDuringEffect = false;
  for (let i = 0; i < 200; i++) {
    const active = await page.getByTestId('fx-layer').getAttribute('data-active');
    if (active && (await alert.isVisible())) {
      const onTop = await alert.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit === el || el.contains(hit);
      });
      expect(onTop).toBe(true);
      checkedDuringEffect = true;
    }
    const sheet = page.getByRole('dialog');
    if (await sheet.isVisible()) {
      const borrow = page.getByRole('button', { name: /Borrow/ });
      await sheet.getByRole('button').last().click();
      void borrow;
    }
    await page.clock.runFor(100);
    if (checkedDuringEffect && (await alert.textContent())?.includes('3 months')) break;
  }
  expect(checkedDuringEffect).toBe(true);
  await expect(alert).toContainText(/Closes in [23] months unless cash is above zero/);
});
