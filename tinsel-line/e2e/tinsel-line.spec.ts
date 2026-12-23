import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  // The train starts at rest and the camera does not sweep, so squares stay where they are.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
});

test.afterEach(() => expect(problems).toEqual([]));

async function ready(page: Page, address = './'): Promise<void> {
  await page.goto(address);
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const saved = (page: Page) => page.evaluate(() => localStorage.getItem('tinsel-line:set'));

/** The middle of the mat, where there is always a square. */
async function middle(page: Page): Promise<{ x: number; y: number }> {
  const box = (await page.locator('#mat').boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test('lay track by dragging, and take it up again', async ({ page }) => {
  await button(page, 'Clear the mat').click();
  await expect(button(page, 'Ride along')).toBeDisabled();
  const empty = await saved(page);
  const { x, y } = await middle(page);
  await page.mouse.move(x - 90, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 6 });
  await page.mouse.up();
  await expect(button(page, 'Ride along')).toBeEnabled();
  await button(page, 'Undo').click();
  expect(await saved(page)).toBe(empty);
  await expect(button(page, 'Ride along')).toBeDisabled();
  // Undo also goes back past clearing the mat.
  await button(page, 'Undo').click();
  await expect(button(page, 'Ride along')).toBeEnabled();
});

test('put a cottage down with a click or a tap, and keep it', async ({ page, hasTouch }) => {
  await button(page, 'Clear the mat').click();
  const empty = await saved(page);
  await button(page, 'Cottage').click();
  const { x, y } = await middle(page);
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  await expect.poll(() => saved(page)).not.toBe(empty);
  const built = await saved(page);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
  expect(await saved(page)).toBe(built);
  await button(page, 'Rubber').click();
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  await expect.poll(() => saved(page)).toBe(empty);
});

test('build with the keyboard', async ({ page }) => {
  await button(page, 'Clear the mat').click();
  await page.locator('#mat').focus();
  await page.keyboard.press('Enter');
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(key);
  await page.keyboard.press('Enter');
  await expect(button(page, 'Ride along')).toBeEnabled();
  await page.keyboard.press('z');
  await expect(page.locator('#where')).toHaveText(/Column \d+ of 12, row \d+ of 9/);
});

test('ride along, whistle, and turn the lights out', async ({ page }) => {
  await button(page, 'Ride along').click();
  await expect(button(page, 'Cottage')).toBeHidden();
  await button(page, 'Slow').click();
  await button(page, 'Whistle').click();
  await button(page, 'Lights out').click();
  await expect(button(page, 'Lights out')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Cottage')).toBeVisible();
});

test('goes on after the track is cleared just after a ride', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button(page, 'Ride along').click();
  await page.waitForTimeout(1500);
  await button(page, 'Get off').click();
  await button(page, 'Clear the mat').click();
  // Still drawing: a new line can be built and ridden.
  await button(page, 'Undo').click();
  await expect(button(page, 'Ride along')).toBeEnabled();
});

test('a link opens the same train set, and undo brings back the old one', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await button(page, 'Surprise me').click();
  const sent = await saved(page);
  await button(page, 'Copy a link to this layout').click();
  await expect(page.locator('#hint')).toContainText('Link copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await button(page, 'Surprise me').click();
  const mine = await saved(page);
  expect(mine).not.toBe(sent);
  await page.goto('about:blank');
  await ready(page, link);
  await expect(page.locator('#hint')).toContainText('Someone sent you a train set');
  await button(page, 'Copy a link to this layout').click();
  await expect(page.locator('#hint')).toContainText('Link copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  // Only looking at it costs the player nothing of their own.
  expect(await saved(page)).toBe(mine);
  await button(page, 'Undo').click();
  expect(await saved(page)).toBe(mine);
  await expect(button(page, 'Undo')).toBeDisabled();
});

test('fits every screen', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1024, height: 700 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll('h1, button, #controls a, #hint, #mat')]
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight || part.scrollWidth > part.clientWidth + 1;
        })
        .map((part) => part.id || part.textContent),
    );
    expect(cut, `at ${size.width}`).toEqual([]);
    expect((await page.locator('#mat').boundingBox())!.height, `at ${size.width}`).toBeGreaterThan(130);
  }
});
