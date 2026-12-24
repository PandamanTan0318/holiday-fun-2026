import { expect, test } from '@playwright/test';

test('every page on the menu has a way back to it', async ({ page }) => {
  test.slow();
  await page.goto('./');
  const pages = await page.locator('nav a, #new-year li a').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
  expect(pages.length).toBeGreaterThan(10);
  for (const address of pages) {
    await page.goto(address);
    const back = page.getByRole('link', { name: 'Back to the home page' });
    await back.click();
    await expect(page, `the way back from ${address}`).toHaveTitle('Holiday fun');
  }
});
