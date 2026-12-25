import { expect, test } from '@playwright/test';

test('open a second stall, then switch between sites on a phone', async ({ page }, info) => {
  await page.clock.install();
  await page.goto('/?at=26&branch');
  const open = page.getByRole('region', { name: 'Open a second stall' });
  await open.scrollIntoViewIfNeeded();
  await open.getByRole('combobox').selectOption('laksa');
  await open.getByRole('button', { name: /Open at/ }).first().click();
  const sites = page.getByRole('region', { name: 'Your stalls' });
  await page.getByRole('group', { name: 'Game speed' }).getByRole('button', { name: '4×', exact: true }).click();
  await sites.getByRole('button').nth(1).click();
  for (let i = 0; i < 40 && !/plates, profit/.test((await sites.textContent()) ?? ''); i++) {
    const sheet = page.getByRole('dialog');
    if ((await sheet.count()) > 0) {
      const away = sheet.first().getByRole('button', { name: /staff|Skip this one/ });
      await ((await away.count()) > 0 ? away.first() : sheet.first().getByRole('button').first()).click();
    }
    await page.clock.runFor(1000);
  }
  await sites.scrollIntoViewIfNeeded();
  await expect(sites).toContainText(/plates, profit/);
  await expect(sites).toContainText('Quality slips');
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
  for (const b of await sites.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  if (info.project.name === 'chromium-phone') await sites.screenshot({ path: '/tmp/sites-phone.png' });
});

test('at two stalls a coffee shop unit opens, with standing orders for managers', async ({ page }) => {
  await page.goto('/?at=26&branch');
  const open = page.getByRole('region', { name: 'Open a second stall' });
  await open.getByRole('button', { name: /Open at/ }).first().click();
  const sites = page.getByRole('region', { name: 'Your stalls' });
  await sites.getByRole('button', { name: /Open at Corner coffee shop/ }).click();
  const orders = sites.getByRole('group', { name: 'Standing orders for your managers' });
  await orders.getByRole('checkbox', { name: 'Send Lunch Rushes to the staff' }).check();
  await expect(orders.getByRole('checkbox', { name: 'Send Lunch Rushes to the staff' })).toBeChecked();
  await expect(orders.getByRole('checkbox')).toHaveCount(6);
  await orders.getByRole('checkbox', { name: 'Keep the price at the going rate' }).check();
  await orders.getByRole('checkbox', { name: 'Keep the price at the going rate' }).uncheck();
  await expect(orders.getByRole('checkbox', { name: 'Keep the price at the going rate' })).not.toBeChecked();
  await expect(orders.getByRole('checkbox', { name: 'Send Lunch Rushes to the staff' })).toBeChecked();
  await expect(sites.getByRole('button', { name: 'Corner coffee shop' })).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('at four sites a central kitchen opens, with its share and taste gap on a phone', async ({ page }, info) => {
  await page.goto('/?at=40&branch&rich');
  await page.getByRole('region', { name: 'Open a second stall' }).getByRole('button', { name: /Open at/ }).first().click();
  const sites = page.getByRole('region', { name: 'Your stalls' });
  await sites.getByRole('button', { name: /Open at Corner coffee shop/ }).click();
  await sites.getByRole('button', { name: /Open at Mall food court/ }).click();
  await sites.getByRole('button', { name: 'Open a central kitchen' }).click();
  const share = sites.getByRole('group', { name: 'Cooked centrally for the other sites' });
  await expect(share.getByRole('button', { name: 'Half' })).toHaveAttribute('aria-pressed', 'true');
  await share.getByRole('button', { name: 'All' }).click();
  await expect(share.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  await expect(sites).toContainText('still taste like the original');
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
  for (const b of await share.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  if (info.project.name === 'chromium-phone') await sites.screenshot({ path: '/tmp/kitchen-phone.png' });
});

test('with a kitchen, two units and a strong name, outlets open company-run or franchised', async ({ page }) => {
  await page.goto('/?at=60&branch&rich&famous');
  await page.getByRole('region', { name: 'Open a second stall' }).getByRole('button', { name: /Open at/ }).first().click();
  const sites = page.getByRole('region', { name: 'Your stalls' });
  await sites.getByRole('button', { name: /Open at Corner coffee shop/ }).click();
  await sites.getByRole('button', { name: /Open at Mall food court/ }).click();
  const city = sites.getByRole('group', { name: 'City mall outlet' });
  await expect(city).toContainText('Open a central kitchen first.');
  await sites.getByRole('button', { name: 'Open a central kitchen' }).click();
  await city.getByRole('button', { name: 'Run it yourself' }).click();
  await sites.getByRole('group', { name: 'Heartland mall outlet' }).getByRole('button', { name: 'Franchise it' }).click();
  await expect(sites.getByRole('button', { name: 'City mall outlet' })).toBeVisible();
  await expect(sites.getByRole('button', { name: 'Heartland mall outlet' })).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
});

test('overseas sites open and list on the Empire tab on a phone', async ({ page }, info) => {
  await page.goto('/?at=90&branch&rich&famous');
  await page.getByRole('region', { name: 'Open a second stall' }).getByRole('button', { name: /Open at/ }).first().click();
  const sites = page.getByRole('region', { name: 'Your stalls' });
  await sites.getByRole('button', { name: /Open at Corner coffee shop/ }).click();
  await sites.getByRole('button', { name: /Open at Mall food court/ }).click();
  await sites.getByRole('button', { name: 'Open a central kitchen' }).click();
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Empire' }).click();
  const abroad = page.getByRole('region', { name: 'Overseas' });
  await expect(abroad.getByRole('group', { name: 'Johor Bahru' })).toContainText('Needs a branded outlet at home first.');
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Stall' }).click();
  await sites.getByRole('group', { name: 'Heartland mall outlet' }).getByRole('button', { name: 'Franchise it' }).click();
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Empire' }).click();
  await abroad.getByRole('group', { name: 'Johor Bahru' }).getByRole('button', { name: /Open here/ }).click();
  await expect(abroad.getByRole('listitem').first()).toContainText('Johor Bahru');
  await expect(abroad.getByRole('listitem').first()).toContainText('Local name 35');
  await expect(abroad.getByRole('listitem').first()).toContainText(/Money at \d+% this year/);
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  expect(fits).toBe(true);
  if (info.project.name === 'chromium-phone') await abroad.screenshot({ path: '/tmp/overseas-phone.png' });
});
