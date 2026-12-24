import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const left = (page: Page) => page.locator('#song');
/** Pulls back from the middle of the room, and lets go. */
async function pull(page: Page, dx: number, dy: number): Promise<void> {
  const { x, y, width, height } = (await page.locator('#view').boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy, { steps: 3 });
  await page.mouse.up();
}
async function open(page: Page, claims: object): Promise<void> {
  await page.evaluate((claims) => localStorage.setItem('wreck-the-halls:claims', claims), JSON.stringify(claims));
  await page.reload();
}

test('pounces, looks innocent and fills in a claim', async ({ page }) => {
  await page.getByRole('button', { name: 'Go on, then' }).click();
  await expect(page.getByRole('heading', { name: 'The Front Hall' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Look innocent' })).toBeDisabled();
  await pull(page, 170, 100);
  await expect(left(page)).toHaveAttribute('aria-label', '8 pounces left');
  await expect(page.locator('#ruin')).not.toHaveText('£0');
  await page.getByRole('button', { name: 'Look innocent' }).click();
  const form = page.getByRole('dialog', { name: 'Claim form' });
  await expect(form).toBeVisible();
  await expect(form).toContainText('Mrs H. Boughs');
  await expect(form.locator('#cause')).toHaveText('A draught.');
  await expect(form.locator('#present')).toHaveText('No');
  await page.waitForTimeout(500);
  await form.getByRole('button', { name: 'Same hall again' }).click();
  await expect(left(page)).toHaveAttribute('aria-label', '9 pounces left');
  await expect(page.locator('#ruin')).toHaveText('£0');
});

test('can be played from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Go on, then' }).press('Enter');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await expect(left(page)).toHaveAttribute('aria-label', '8 pounces left');
  await expect(page.locator('#news')).toContainText('8 left', { timeout: 10_000 });
  await page.getByRole('button', { name: 'Halls' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Space');
  await expect(left(page)).toHaveAttribute('aria-label', '7 pounces left');
  await page.keyboard.press('r');
  await expect(left(page)).toHaveAttribute('aria-label', '9 pounces left');
});

test('a small pull is a change of mind', async ({ page }) => {
  await page.getByRole('button', { name: 'Go on, then' }).click();
  await pull(page, 5, 5);
  await expect(left(page)).toHaveAttribute('aria-label', '9 pounces left');
});

test('moves on when they’ve had enough, and keeps the last hall to itself', async ({ page }) => {
  await page.getByRole('button', { name: 'Halls' }).click();
  await expect(page.locator('.home:enabled')).toHaveCount(1);
  await expect(page.getByRole('dialog')).not.toContainText('Valhalla');
  const enough = { paws: 1, ruin: 500, mischief: [] };
  await open(page, { total: 1000, claims: 2, halls: { front: enough, village: enough } });
  await page.getByRole('button', { name: 'Go on, then' }).click();
  await expect(page.getByRole('heading', { name: 'The School Hall' })).toBeVisible();
  await page.getByRole('button', { name: 'Halls' }).click();
  await expect(page.locator('.home:enabled')).toHaveCount(3);
  await expect(page.locator('#tally')).toHaveText('£1,000 of damage in 2 claims.');
  await page.getByRole('button', { name: /The Village Hall/ }).click();
  await expect(page.getByRole('heading', { name: 'The Village Hall' })).toBeVisible();
});

test('every hall opens', async ({ page }) => {
  const ids = ['front', 'village', 'school', 'town', 'great', 'mirrors', 'concert', 'banquet', 'last'];
  await open(page, { total: 1, claims: 1, halls: Object.fromEntries(ids.map((id) => [id, { paws: 1, ruin: 1, mischief: [] }])) });
  for (let i = 0; i < ids.length; i++) {
    await page.getByRole('button', { name: 'Halls' }).click();
    await page.locator('.home').nth(i).click();
    await pull(page, i % 2 ? -120 : 120, 120);
    await expect(left(page)).toHaveAttribute('aria-label', '8 pounces left');
  }
});

test('fits on a small phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(page.getByRole('button', { name: 'Go on, then' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Go on, then' }).click();
  await expect(page.getByRole('button', { name: 'Look innocent' })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(568);
});
