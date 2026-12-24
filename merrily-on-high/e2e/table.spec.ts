import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const play = (page: Page) => page.getByRole('button', { name: 'Play', exact: true });
const line = (page: Page) => page.locator('#bulletin');
async function launch(page: Page): Promise<void> {
  await expect(line(page)).toContainText('plunger');
  await page.keyboard.down('Space');
  await page.waitForTimeout(500);
  await page.keyboard.up('Space');
}

test('launches a ball and scores', async ({ page }) => {
  await play(page).click();
  await launch(page);
  await expect(line(page)).not.toContainText('plunger');
  await expect(page.locator('.reel:not(.idle)').nth(1)).toBeVisible({ timeout: 15_000 });
});

test('stops for the card, and can be given up', async ({ page }) => {
  await play(page).click();
  await launch(page);
  await page.keyboard.press('p');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Give up this game' }).click();
  await expect(play(page)).toBeVisible();
});

test('the space bar goes back to the plunger after a button is pressed', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'keys and a mouse');
  await play(page).click();
  await page.getByRole('button', { name: 'Sound' }).click();
  await launch(page);
  await expect(line(page)).not.toContainText('plunger');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
});

test('a finger pulls the plunger', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'fingers');
  await play(page).tap();
  await expect(line(page)).toContainText('Hold anywhere');
  await page.touchscreen.tap(100, 500);
  await expect(line(page)).not.toContainText('Hold anywhere');
});

test('plays to the end and paints the score on the board', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'once is enough');
  test.slow();
  await page.evaluate(() => localStorage.setItem('merrily-on-high:tower', '{"floor":2,"board":[{"who":"MUM","score":10}]}'));
  await page.clock.install();
  await page.reload();
  await expect(page.locator('#story')).toContainText('the ringing chamber');
  await play(page).click();
  // Nobody's at the flippers, so it doesn't take long, and less on a clock that can be hurried.
  const sign = page.getByLabel(/Your initials/);
  for (let i = 0; i < 90 && !(await sign.isVisible()); i++) {
    await page.keyboard.down('Space');
    await page.clock.runFor(400);
    await page.keyboard.up('Space');
    await page.clock.runFor(1600);
  }
  await page.clock.runFor(800);
  await sign.fill('dad');
  await page.getByRole('button', { name: 'Paint it on' }).click();
  await expect(page.locator('#board tr')).toHaveCount(2);
  await expect(page.locator('#board tr').first()).toContainText('DAD');
  await expect(page.getByRole('button', { name: 'Play again' })).toBeFocused();
  await page.reload();
  await expect(page.locator('#board tr').first()).toContainText('DAD');
});

for (const [width, height] of [[320, 568], [568, 320], [1280, 570]] as const)
  test(`everything fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(play(page)).toBeInViewport({ ratio: 1 });
    await play(page).click();
    const table = (await page.locator('#table').boundingBox())!;
    expect(table.width).toBeGreaterThan(200);
    const keys = (await page.locator('header').boundingBox())!;
    const reels = (await page.locator('#reels').boundingBox())!;
    const apart = reels.x >= keys.x + keys.width || reels.y >= keys.y + keys.height;
    expect(apart).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
