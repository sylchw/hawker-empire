import { expect, test } from '@playwright/test';

test('the hygiene grade shows on the stall, and cleaning can be set on the Stall tab', async ({ page }, info) => {
  await page.goto('/?at=3');
  const badge = page.getByLabel(/Hygiene grade [A-D]/);
  await expect(badge).toBeVisible();
  await expect(badge).toBeInViewport();
  const section = page.getByRole('region', { name: 'Hygiene' });
  await section.scrollIntoViewIfNeeded();
  await expect(section).toContainText(/Grade [A-D]/);
  await section.getByRole('button', { name: 'Thorough' }).click();
  await expect(section.getByRole('button', { name: 'Thorough' })).toHaveAttribute('aria-pressed', 'true');
  await expect(section).toContainText('$150 a month');
  for (const b of await section.getByRole('button').all()) {
    const box = (await b.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  if (info.project.name === 'chromium-phone') await page.screenshot({ path: '/tmp/hygiene-phone.png' });
});
