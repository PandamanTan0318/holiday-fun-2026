import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

async function visit(page: Page, walked?: object): Promise<void> {
  await page.addInitScript((kept) => {
    if (kept && !localStorage.getItem('best-foot-forward:walked')) localStorage.setItem('best-foot-forward:walked', kept);
  }, walked ? JSON.stringify(walked) : null);
  await page.goto('./');
}
const kept = (page: Page): Promise<{ doors: (number | null)[]; open: number; far: number } | null> => page.evaluate(() => JSON.parse(localStorage.getItem('best-foot-forward:walked') ?? 'null') as never);
/** Drags the back foot past the other one. */
async function step(page: Page, units = 135): Promise<void> {
  const { width, height } = page.viewportSize()!;
  const unit = Math.min((height - 40) / 425, width / 400);
  const [x, y] = [width * 0.35, height * 0.45];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(x + (units * unit * i) / 10, y - Math.sin((i / 10) * Math.PI) * 36 * unit);
    await page.waitForTimeout(25);
  }
  await page.mouse.up();
  await page.waitForTimeout(260);
}

test('walks to the first door, and on to the next', async ({ page }) => {
  await visit(page);
  await expect(page.locator('.door:enabled')).toHaveCount(1);
  await page.locator('#go').click();
  await expect(page.locator('#says')).toContainText('drag');
  for (let i = 0; i < 30 && !(await kept(page)); i++) await step(page, i ? 135 : 90);
  await expect(page.locator('#who')).toHaveText('Mrs Imrie, number 1');
  await expect(page.locator('#who')).toBeFocused();
  await expect(page.locator('#marks li')).toHaveCount(3);
  expect((await kept(page))!.open).toBe(2);
  await page.locator('#on').click();
  await expect(page.locator('#says')).toContainText('bins');
  await page.locator('#doors').click();
  await expect(page.locator('.door:enabled')).toHaveCount(2);
  await expect(page.locator('.door').nth(1)).toBeFocused();
  await page.reload();
  await expect(page.locator('#go')).toHaveText('On to number 3');
});

test('walks with the arrow keys, and keeps how far it got on the long way home', async ({ page }) => {
  await visit(page);
  await page.locator('#long').press('Enter');
  await expect(page.locator('#view')).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(480);
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(350);
  }
  await expect(page.locator('#bells-left')).not.toHaveText('0 m');
  await page.locator('#doors').click();
  await expect(page.locator('#long')).toContainText('best');
  expect((await kept(page))!.far).toBeGreaterThan(0);
});

test('falls over, and gets up again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page);
  await page.locator('#go').click();
  // On one leg, for much too long.
  await page.keyboard.down('ArrowUp');
  await expect(page.locator('#says')).toHaveText('Up you get.', { timeout: 25_000 });
  await page.keyboard.up('ArrowUp');
  await expect(page.locator('#bells-left')).toHaveText('12 bells left');
});

test('has something to say when every door’s been answered', async ({ page }) => {
  await visit(page, { doors: [7, 7, 7, 7, 7, 7, 7, 7, 3], open: 9, far: 120 });
  await expect(page.locator('#go')).toHaveText('Up the Brae again');
  await expect(page.locator('#long')).toContainText('120 m');
  await expect(page.locator('.door').nth(8)).toContainText('2 of 3');
  await page.locator('.door').nth(8).click();
  await expect(page.locator('#says')).toContainText('no light on');
});

test('keeps the way out in sight on any screen', async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 844], [568, 320], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await visit(page);
    await expect(page.locator('a[href="../"]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#go')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('#go').click();
    await expect(page.locator('#bells')).toBeInViewport({ ratio: 1 });
  }
});
