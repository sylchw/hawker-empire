import { expect, test } from '@playwright/test';

test('a waving regular can be tapped on a phone and tells a story', async ({ page }, info) => {
  await page.goto('/?at=3&wave');
  const wave = page.getByRole('button', { name: 'Madam Tan is waving at you' });
  await expect(wave).toBeVisible();
  await expect(wave).toBeInViewport();
  expect((await wave.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  if (info.project.name === 'chromium-phone') await page.screenshot({ path: '/tmp/regular-phone.png' });
  await wave.click();
  const story = page.getByRole('dialog', { name: 'Madam Tan' });
  await expect(story).toContainText('since it opened');
  await story.getByRole('button', { name: 'Thank them' }).click();
  await expect(wave).toBeHidden();
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'People' }).click();
  await expect(page.getByRole('region', { name: 'Regulars' })).toContainText('1 of 3 stories heard');
});
