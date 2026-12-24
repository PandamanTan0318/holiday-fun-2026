import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  await page.goto('./');
});

test.afterEach(() => expect(problems).toEqual([]));

const board = (page: Page) => page.locator('#board');
const serve = (page: Page) => page.getByRole('button', { name: 'Serve' });

test('shows a customer and their order', async ({ page }) => {
  await expect(page.locator('#customer')).toContainText(', 1 of 6');
  await expect(page.locator('#wants')).toContainText('Wants a');
});

test('piping icing changes the cookie', async ({ page }) => {
  const picture = () => board(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const before = await picture();
  const { x, y, width, height } = (await board(page).boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 40, y + height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(picture).not.toBe(before);
});

test('serving a plain cookie to a customer who wants icing and sprinkles shows what is missing', async ({ page }) => {
  await serve(page).click();
  await expect(page.locator('#notice')).toContainText(/Not quite|wanted a|Missed|coins/);
  await page.waitForTimeout(1900);
  await expect(page.locator('#customer')).toContainText(', 2 of 6');
});

test('the keyboard pipes and shakes the cookie', async ({ page }) => {
  await board(page).focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await page.keyboard.press('s');
  await expect(page.getByRole('button', { name: 'Sprinkles' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
});

test('a shift ends after six customers, and can be started again', async ({ page }) => {
  for (let customer = 0; customer < 6; customer++) {
    await serve(page).click();
    await page.waitForTimeout(1900);
  }
  await expect(page.locator('#shift')).toBeVisible();
  await expect(page.locator('#summary')).toContainText('You served 6 of 6');
  await page.getByRole('button', { name: 'Another shift' }).click();
  await expect(page.locator('#shift')).toBeHidden();
  await expect(page.locator('#customer')).toContainText(', 1 of 6');
});
