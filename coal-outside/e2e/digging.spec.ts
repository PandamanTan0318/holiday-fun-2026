import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const KEY = 'coal-outside:pit';
const [WIDE, DEEP, SHAFT] = [19, 125, 9];
/** A pit of plain earth, with whatever’s wanted in it. */
async function start(page: Page, book: object, things: readonly (readonly [number, number, string])[] = []): Promise<void> {
  const pieces = Array.from({ length: WIDE * DEEP }, () => '.');
  for (const [x, y, piece] of things) pieces[y * WIDE + x] = piece;
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEY, JSON.stringify({ seed: 1, pieces: pieces.join(''), trips: 4, ...book })]);
  await page.reload();
  await page.locator('#begin').click();
}
const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as { money: number; trips: number; found: string[]; ended: boolean; levels: { drill: number }; sack: number[] | null }, KEY);
async function goDown(page: Page): Promise<void> {
  await page.waitForTimeout(450);
  await page.locator('#down').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'down', { timeout: 15_000 });
}
async function comeUp(page: Page): Promise<void> {
  await page.waitForTimeout(450);
  await page.locator('#bell').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'top', { timeout: 15_000 });
}

test('digs some coal, comes up, and is paid for it', async ({ page }) => {
  await page.locator('#begin').click();
  await expect(page.locator('#orders li')).toHaveCount(3);
  await start(page, { orders: [{ who: 0, kind: 0, wants: 2, got: 0 }, { who: 1, kind: 1, wants: 5, got: 0 }, { who: 2, kind: 1, wants: 5, got: 0 }] }, [[7, 1, 'c'], [6, 1, 'c'], [5, 1, 'c']]);
  await goDown(page);
  await page.keyboard.down('ArrowLeft');
  await expect(page.locator('#load-says')).toHaveText('3 of 12', { timeout: 15_000 });
  await page.keyboard.up('ArrowLeft');
  await comeUp(page);
  await expect(page.locator('#report')).toContainText('2 lumps put towards the list.');
  await expect(page.locator('#report')).toContainText('Derek: all there. £8.');
  await expect(page.locator('#report')).toContainText('1 lump sold for £2.');
  await expect(page.locator('#money')).toHaveText('£10 in the tin. 5 trips down');
});

test('goes where it’s pointed', async ({ page }) => {
  await start(page, {}, [[7, 1, 'c']]);
  await goDown(page);
  const box = (await page.locator('#pit').boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page.locator('#load-says')).toHaveText('1 of 12', { timeout: 15_000 });
  await page.mouse.up();
});

test('buys one thing at a time, and only what can be paid for', async ({ page }) => {
  await start(page, { money: 400 });
  await page.getByRole('button', { name: 'Buy A pick, £60' }).dblclick();
  await expect(page.locator('#money')).toContainText('£340');
  expect((await saved(page)).levels.drill).toBe(1);
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Buy A better pick, £260' }).click();
  await expect(page.getByRole('button', { name: 'Buy A clockwork drill' })).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByRole('button', { name: 'Buy A clockwork drill' })).toBeFocused();
});

test('keeps what’s found, and a trip that was cut short', async ({ page }) => {
  await page.locator('#begin').click();
  await goDown(page);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1200);
  await page.keyboard.up('ArrowLeft');
  await page.reload();
  await expect(page.locator('#begin')).toHaveText('Keep digging');
  await page.locator('#begin').click();
  await expect(page.locator('#pugh')).toContainText('We hauled you up');
  expect((await saved(page)).trips).toBe(1);
  expect((await saved(page)).sack).toBeNull();
  await start(page, { found: ['tape', 'pie'] });
  await page.locator('#open-museum').click();
  await expect(page.locator('#museum')).toContainText('The end of the sticky tape');
  await expect(page.locator('#museum')).toContainText('We shan’t say whose.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#museum')).toBeHidden();
});

test('gets to the bottom, and can start another', async ({ page }) => {
  const hall = Array.from({ length: 17 }, (_, i) => [SHAFT, DEEP - 19 + i, ' '] as const);
  await start(page, { deepest: 9, stop: 9, levels: { drill: 5, flask: 5, sack: 5, lamp: 3 }, found: ['tape'] }, hall);
  await goDown(page);
  await page.keyboard.down('ArrowDown');
  const tree = page.locator('#tree');
  await expect(tree).toBeVisible({ timeout: 20_000 });
  await page.keyboard.up('ArrowDown');
  // It isn’t skipped by accident.
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Escape');
  await expect(tree).toBeVisible();
  for (let i = 0; i < 5; i += 1) {
    await page.waitForTimeout(400);
    await page.locator('#tree-next').click();
  }
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'top', { timeout: 15_000 });
  await expect(page.locator('#report')).toContainText('Bottom of the pit in 5 trips.');
  await expect(page.locator('#list-name')).toHaveText('The list');
  await page.locator('#open-new').click();
  await page.locator('#new-yes').click();
  await expect(page.locator('#money')).toHaveText('£0 in the tin');
  await expect(page.locator('#open-museum')).toHaveText('Museum: 2 of 36');
  expect((await saved(page)).ended).toBe(false);
});

for (const [width, height] of [[320, 568], [568, 320]] as const) test(`everything fits at ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await start(page, { crackers: 3, deepest: 2, stop: 2 });
  await expect(page.locator('#down')).toBeInViewport({ ratio: 1 });
  await goDown(page);
  for (const id of ['#pies', '#tea', '#load', '#bell', '#cracker']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
});
