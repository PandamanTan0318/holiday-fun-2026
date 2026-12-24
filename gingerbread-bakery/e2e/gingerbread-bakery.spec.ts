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

test('ticks off the order as the cookie comes along, and takes a step back', async ({ page }) => {
  const wanted = (await page.locator('#wants').textContent())!;
  const icing = /with (\w+) icing/.exec(wanted)![1]!;
  const shape = /Wants a (.+?) with/.exec(wanted)![1]!;
  await page.getByRole('radio', { name: shape, exact: true }).click();
  await page.getByRole('radio', { name: icing, exact: true }).click();
  await expect(page.locator('#checks li').first()).toHaveClass('right');
  await expect(page.locator('#checks li').nth(1)).not.toHaveClass('right');
  await board(page).click();
  await expect(page.locator('#checks li').nth(1)).toHaveClass('right');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#checks li').nth(1)).not.toHaveClass('right');
});

test('opens the days that have been earned, with what came in on them', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('gingerbread-bakery:days', '[3,1,2,1]'));
  await page.reload();
  await expect(page.locator('#day')).toHaveText('Day 5');
  await expect(page.getByRole('radio', { name: 'Bell' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Silver balls' })).toBeHidden();
  await page.locator('#day').click();
  await expect(page.getByRole('button', { name: 'Day 6, not yet' })).toBeDisabled();
  await page.getByRole('button', { name: 'Day 1, 3 of 3 stars' }).click();
  await expect(page.locator('#day')).toHaveText('Day 1');
  await expect(page.getByRole('radio', { name: 'Bell' })).toHaveCount(0);
});

test('nobody loses patience before the first touch', async ({ page }) => {
  const left = async () => Number(await page.locator('#patience').getAttribute('aria-valuenow'));
  await page.waitForTimeout(1500);
  expect(await left()).toBe(100);
  await board(page).click();
  await expect.poll(left).toBeLessThan(100);
});

test('fits every screen', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('gingerbread-bakery:days', '[1,1,1,1,1,1,1,1,1,1,1]'));
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `sideways at ${size.width}`).toBe(0);
    await page.getByRole('button', { name: 'Serve' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Serve' })).toBeInViewport({ ratio: 1 });
  }
});

test('sprinkles dragged in from beside the cookie have their own step back', async ({ page }) => {
  const undo = page.getByRole('button', { name: 'Undo' });
  await page.getByRole('button', { name: 'Sprinkles' }).click();
  await page.locator('#board').scrollIntoViewIfNeeded();
  const box = (await page.locator('#board').boundingBox())!;
  await page.mouse.move(box.x + 24, box.y + box.height / 8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(undo).toBeDisabled();
});
