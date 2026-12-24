import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await expect(page.locator('body.ready')).toBeVisible({ timeout: 30_000 });
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
/** Presses in the first moment after a change are taken for part of the one before. */
const settle = (page: Page) => page.waitForTimeout(450);

test('moves off when asked to, and follows the wreaths', async ({ page }) => {
  test.slow();
  await button(page, /Moving off/).click();
  await expect(page.locator('#says')).toContainText('I’m Brenda');
  await expect(page.locator('#job')).toHaveText('Wreath 1 of 13');
  await expect(page.locator('#keys')).toContainText('move off');
  await settle(page);
  // Straight ahead and a little up is through the first one.
  await page.keyboard.press('Space');
  await expect(page.locator('#keys')).toBeEmpty();
  await expect(page.locator('#job')).toHaveText('Wreath 2 of 13', { timeout: 30_000 });
});

test('steers by dragging, and marks a parcel that goes astray', async ({ page }) => {
  test.slow();
  await button(page, /Deliveries/).click();
  await settle(page);
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.mouse.move(width / 2 - 60, height / 2 - 20, { steps: 4 });
  await expect(page.locator('#stick')).toHaveClass('on');
  await page.mouse.up();
  await expect(page.locator('#minors')).toHaveText('No minors');
  await button(page, 'Drop').click();
  await expect(page.locator('#minors')).not.toHaveText('No minors', { timeout: 20_000 });
});

test('pulls over, carries on and gets out', async ({ page }) => {
  await button(page, /Low bridges/).click();
  await settle(page);
  await page.keyboard.press('Escape');
  const paused = page.getByRole('dialog', { name: 'Pulled over' });
  await expect(paused).toBeVisible();
  await expect(button(page, 'Carry on')).toBeFocused();
  await button(page, 'Carry on').click();
  await expect(paused).toBeHidden();
  // Space is for parcels, not for the button that was pressed last.
  await page.keyboard.press('Space');
  await expect(paused).toBeHidden();
  await settle(page);
  await button(page, 'Pause').click();
  await button(page, 'Get out').click();
  await expect(page.getByRole('heading', { name: 'You Better Watch Out' })).toBeVisible();
  await expect(button(page, /Low bridges/)).toBeFocused();
});

test('Space drops a parcel whatever the mouse pressed last', async ({ page }) => {
  await button(page, /Deliveries/).click();
  await settle(page);
  await button(page, 'Whoa').click();
  await expect(page.locator('#keys')).toBeEmpty();
  await page.keyboard.press('Space');
  await expect(button(page, 'Whoa')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#minors')).not.toHaveText('No minors', { timeout: 20_000 });
});

test('goes for a drive in any light, and remembers what was passed', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('watch-out:record', JSON.stringify({ passed: { off: { minors: 0, seconds: 50 }, drops: { minors: 3, seconds: 70 } }, seen: ['whale'], drops: 7 })));
  await page.reload();
  await expect(button(page, /Moving off/)).toContainText('Clean sheet');
  await expect(button(page, /Deliveries/)).toContainText('3 minors');
  await expect(button(page, /Just go for a drive/)).toContainText('1 of 10 odd things found. Most chimneys: 7.');
  await button(page, /Just go for a drive/).click();
  await settle(page);
  await expect(page.locator('#job')).toHaveText('0 of 45 delivered');
  await button(page, 'Change the light').click();
  await expect(page.locator('#dash')).toBeFocused();
});

test('fits small screens', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await page.reload();
    await expect(page.locator('body.ready')).toBeVisible({ timeout: 30_000 });
    await button(page, /Just go for a drive/).click();
    await settle(page);
    const boxes = [];
    for (const thing of ['header', '#sheet', '#pedals', '#brenda']) {
      const box = (await page.locator(thing).boundingBox())!;
      expect(box.x, thing).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, thing).toBeLessThanOrEqual(size.width);
      expect(box.y + box.height, thing).toBeLessThanOrEqual(size.height);
      boxes.push({ thing, ...box });
    }
    for (const a of boxes) for (const b of boxes) if (a !== b) expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${a.thing} over ${b.thing} at ${size.width}`).toBe(true);
  }
});
