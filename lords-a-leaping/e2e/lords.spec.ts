import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const IDS = ['partridge', 'doves', 'hens', 'calling', 'rings', 'geese', 'swans', 'maids', 'ladies', 'lords', 'pipers', 'drummers'];
async function open(page: Page, cleared: number, more: object = {}): Promise<void> {
  const dishes = Object.fromEntries(IDS.slice(0, cleared).map((id) => [id, { in: 255, best: 8, fewest: 0 }]));
  await page.evaluate((text) => localStorage.setItem('lords-a-leaping:minutes', text), JSON.stringify({ dishes, letter: false, hats: false, ...more }));
  await page.reload();
}
async function start(page: Page): Promise<void> {
  await page.locator('#begin').click();
  await expect(page.getByRole('button', { name: 'Lift the lid' })).toBeVisible();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Lift the lid' }).click();
}

test('gives a lord an honour, and takes it back', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('heading', { name: 'A Partridge' })).toBeVisible();
  await page.waitForTimeout(2500);
  // Whoever’s near the tureen by now.
  const { x, y, width, height } = (await page.locator('#dish').boundingBox())!;
  await page.mouse.click(x + ((12 + 62) / 408) * width, y + ((12 + 138) / 240) * height);
  await expect(page.locator('#news')).toContainText('Master of the Rolls');
  await expect(page.getByRole('button', { name: 'Master of the Rolls, 2 left' })).toBeVisible();
  await page.getByRole('button', { name: 'Take back five seconds' }).click();
  await expect(page.getByRole('button', { name: 'Master of the Rolls, 3 left' })).toBeVisible();
});

test('can be played from the keyboard', async ({ page }) => {
  test.slow();
  await page.locator('#begin').press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  // The first lord’s on the ground and walking.
  await page.waitForTimeout(5200);
  await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 9; i++) if (!(await page.locator('#news').textContent())?.includes('Lord Knows')) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('#news')).toContainText('Arise, Lord Knows');
  await page.keyboard.press('f');
  await expect(page.locator('#tally')).toContainText('in', { timeout: 5000 });
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('r');
  await expect(page.getByRole('button', { name: 'Master of the Rolls, 3 left' })).toBeVisible();
});

test('says so when there’s no quorum', async ({ page }) => {
  await open(page, 1);
  await start(page);
  await page.getByRole('button', { name: 'Hurry up' }).click();
  // Left alone, they all walk into the pond.
  const result = page.getByRole('dialog', { name: 'No quorum' });
  await expect(result).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Read the result' }).click();
  await page.waitForTimeout(400);
  await result.getByRole('button', { name: 'Take back ten seconds' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tally')).not.toContainText('quorum');
});

test('serves the dishes one at a time, and keeps the minutes', async ({ page }) => {
  await page.getByRole('button', { name: 'Dishes' }).click();
  await expect(page.locator('.dish:enabled')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await open(page, 3);
  await page.getByRole('button', { name: 'Minutes' }).click();
  await expect(page.locator('#sum')).toContainText('24 of 120');
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Dishes' }).click();
  await expect(page.locator('.dish:enabled')).toHaveCount(4);
  await expect(page.locator('#hats')).toBeHidden();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Four Calling Birds/ }).click();
  await expect(page.getByRole('dialog', { name: 'Four Calling Birds' })).toContainText('tin mines');
});

test('every dish can be served', async ({ page }) => {
  await open(page, 12, { letter: true, hats: true });
  for (let i = 0; i < IDS.length; i++) {
    await page.getByRole('button', { name: 'Dishes' }).click();
    await page.waitForTimeout(400);
    await page.locator('.dish').nth(i).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Lift the lid' }).click();
    await expect(page.locator('.honour').first()).toBeVisible();
  }
});

test('fits on a small phone on its side', async ({ page }) => {
  await open(page, 9);
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(page.locator('#begin')).toBeInViewport({ ratio: 1 });
  await start(page);
  for (const name of [/Rolls/, /Lord Chancellor/, 'Pause', 'Ask the Clerk']) await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Ask the Clerk' }).click();
  await expect(page.locator('#news')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(568);
});
