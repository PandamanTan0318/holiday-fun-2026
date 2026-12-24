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

interface Lull {
  house: string;
  wave: number;
  purse: number;
  kisses: number;
  baby: number;
  things: { kind: string; x: number; y: number; level: number; branch: number; spent: number; fresh: boolean }[];
}
/** Come back to an evening that is already under way. */
async function carryOn(page: Page, lull: Partial<Lull>, held: Record<string, number> = {}): Promise<void> {
  await page.evaluate(([one, houses]) => {
    localStorage.setItem('aunts-go-marching:lull', JSON.stringify({ house: 'hall', wave: 1, purse: 200, kisses: 0, baby: 0, things: [], ...one }));
    localStorage.setItem('aunts-go-marching:plans', JSON.stringify({ held: houses, met: [], reunion: 0 }));
  }, [lull, held] as const);
  await page.reload();
  await page.getByRole('button', { name: /^Carry on/ }).click();
  // Any sooner and a tap on the plan would be half of a double click.
  await page.waitForTimeout(450);
}
/** Where a tile is on the screen, from the size of the plan. */
async function tile(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const { x: left, y: top, width, height } = (await page.locator('#board').boundingBox())!;
  const size = (across: number, down: number) => Math.min(width / (across + 0.7), height / (down + 0.9));
  const tall = size(9, 14) > size(14, 9);
  const [across, down, one] = tall ? [9, 14, size(9, 14)] : [14, 9, size(14, 9)];
  const [a, d] = tall ? [y, x] : [x, y];
  return { x: left + (width - across * one) / 2 + (a + 0.5) * one, y: top + (height - down * one) / 2 + (d + 0.62) * one };
}
const press = async (page: Page, hasTouch: boolean, spot: { x: number; y: number }) => (hasTouch ? page.touchscreen.tap(spot.x, spot.y) : page.mouse.click(spot.x, spot.y));
const purse = (page: Page) => page.locator('#purse');

test('puts something down, makes it better and puts it away', async ({ page, hasTouch }) => {
  await expect(page.locator('.plan:not(:disabled)')).toHaveCount(1);
  await page.getByRole('button', { name: /Our hall/ }).click();
  await expect(purse(page)).toHaveText('150p');
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: /^Mince pies/ }).click();
  await press(page, hasTouch, await tile(page, 2, 2));
  await expect(page.locator('#note')).toContainText('Not on the carpet');
  await press(page, hasTouch, await tile(page, 3, 3));
  await expect(purse(page)).toHaveText('100p');
  // Any sooner and it would be a double click.
  await page.waitForTimeout(450);
  await press(page, hasTouch, await tile(page, 3, 3));
  await page.getByRole('button', { name: /^Warm ones/ }).click();
  await expect(purse(page)).toHaveText('55p');
  await expect(page.getByRole('button', { name: /^Brandy butter/ })).toBeVisible();
  await page.getByRole('button', { name: 'Put it away, +95p' }).click();
  await expect(purse(page)).toHaveText('150p');
});

test('drags something from the tray', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Dragged with a mouse');
  await page.getByRole('button', { name: /Our hall/ }).click();
  const card = (await page.getByRole('button', { name: /^Uncle Norman/ }).boundingBox())!;
  const to = await tile(page, 5, 4);
  await page.mouse.move(card.x + 20, card.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(purse(page)).toHaveText('80p');
  await expect(page.locator('.card[aria-pressed="true"]')).toHaveCount(0);
});

test('plays from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: /Our hall/ }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('1');
  await expect(page.locator('#board')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#said')).toHaveText(/^\d+, \d+: free/);
  await page.keyboard.press('Enter');
  await expect(purse(page)).toHaveText('100p');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#tray')).toBeVisible();
  await page.keyboard.press('n');
  await expect(page.locator('#in')).toHaveText('They’re in');
  await page.keyboard.press('p');
  await expect(page.locator('#pause')).toHaveText('Carry on');
});

test('holds a house, and opens the next', async ({ page }) => {
  test.slow();
  const things = [[3, 1], [3, 3], [5, 3], [5, 5], [8, 5], [8, 3], [10, 3], [10, 1]].map(([x, y]) => ({ kind: 'pies', x: x!, y: y!, level: 3, branch: 0, spent: 190, fresh: false }));
  await carryOn(page, { wave: 5, things });
  for (let i = 0; i < 2; i++) await page.locator('#pace').click();
  await page.getByRole('button', { name: 'Let the next lot in' }).click();
  await expect(page.getByRole('heading', { name: 'Held!' })).toBeFocused({ timeout: 40_000 });
  await expect(page.getByRole('img', { name: '3 of 3 rosettes' })).toBeVisible();
  await page.getByRole('button', { name: 'Next: The front room' }).click();
  await expect(purse(page)).toHaveText('180p');
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page.locator('#aunts-go-marching .note')).toHaveText('1 of 8 houses held');
});

test('does not offer an older evening once a new one has begun', async ({ page }) => {
  await carryOn(page, { wave: 4, purse: 777 });
  await page.getByRole('button', { name: 'Houses' }).click();
  await page.locator('[data-house="hall"]').click();
  await expect(purse(page)).toHaveText('150p');
  await page.getByRole('button', { name: 'Let them in' }).click();
  await page.getByRole('button', { name: 'Houses' }).click();
  await expect(page.locator('#carry')).toBeHidden();
});

test('gets kissed to bits, and has another go at the same wave', async ({ page }) => {
  test.slow();
  await carryOn(page, { kisses: 9, wave: 2 });
  for (let i = 0; i < 2; i++) await page.locator('#pace').click();
  await page.locator('#in').click();
  await expect(page.getByRole('heading', { name: 'Kissed to bits' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Try wave 3 again' }).click();
  await expect(page.locator('#cheeks')).toHaveAttribute('aria-label', '9 of 10 kisses');
  await expect(page.locator('#in')).toHaveText('Let the next lot in');
  await expect(page.locator('#where')).toBeFocused();
});

test('ends with Nana', async ({ page }) => {
  test.slow();
  const all = Object.fromEntries(['hall', 'lounge', 'church', 'stairs', 'kitchen', 'garden', 'hotel'].map((id) => [id, 1]));
  await carryOn(page, { house: 'nanas', wave: 11, kisses: 2 }, all);
  for (let i = 0; i < 2; i++) await page.locator('#pace').click();
  await page.locator('#in').click();
  await expect(page.getByRole('heading', { name: 'It was only Nana' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'The reunion' }).click();
  await expect(page.locator('#where')).toHaveText('The reunion');
});

test('does not take a double click for two wishes', async ({ page, hasTouch }) => {
  await carryOn(page, { purse: 900, things: [{ kind: 'pies', x: 3, y: 3, level: 1, branch: 0, spent: 50, fresh: false }] });
  await press(page, hasTouch, await tile(page, 3, 3));
  await page.getByRole('button', { name: /^Warm ones/ }).dblclick();
  await expect(purse(page)).toHaveText('855p');
  await page.waitForTimeout(550);
  await page.getByRole('button', { name: /^Brandy butter/ }).dblclick();
  await expect(purse(page)).toHaveText('760p');
  await expect(page.locator('#thing h3')).toHaveText('Brandy butter');
});

test('does not put down something else when the thing dragged is too dear', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Dragged with a mouse');
  await carryOn(page, { purse: 60 });
  await page.getByRole('button', { name: /^Mince pies/ }).click();
  const card = (await page.getByRole('button', { name: /^Uncle Norman/ }).boundingBox())!;
  const to = await tile(page, 5, 4);
  await page.mouse.move(card.x + 20, card.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('#note')).toContainText('costs 70p');
  await expect(purse(page)).toHaveText('60p');
  // The tray still works from the keyboard afterwards.
  await page.getByRole('button', { name: /^Mince pies/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.card[aria-pressed="true"]')).toHaveCount(1);
});

test('stops the clock while somebody is reading about an aunt', async ({ page }) => {
  await carryOn(page, { house: 'hall', wave: 1 });
  await page.locator('#in').click();
  await expect(page.locator('#in')).toHaveText(/Let more in/, { timeout: 20_000 });
  await page.locator('.who').first().click();
  await expect(page.getByRole('heading', { name: 'Know your aunts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause')).toHaveText('Carry on');
});

for (const [width, height] of [[320, 568], [568, 320], [375, 667], [1024, 600], [1280, 570]] as const) {
  test(`keeps everything in reach at ${width} by ${height}`, async ({ page, hasTouch }) => {
    await page.setViewportSize({ width, height });
    await carryOn(page, { house: 'garden', wave: 8, purse: 99999, kisses: 9, things: [{ kind: 'album', x: 7, y: 5, level: 2, branch: 0, spent: 245, fresh: false }] }, { hall: 1, lounge: 1, church: 1, stairs: 1, kitchen: 1 });
    const inReach = async (what: string) => {
      const seen = await page.locator(what).first().evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const middle = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        // The whole of it, and not only its middle.
        const box = element.closest('#thing')?.getBoundingClientRect();
        if (box && bottom > box.bottom + 1) return false;
        return left >= -1 && right <= innerWidth + 1 && top >= -1 && bottom <= innerHeight + 1 && !!middle && element.contains(middle);
      });
      expect(seen, what).toBe(true);
    };
    for (const what of ['#in', '#baby', '#pause', '#pace', '#tray .card:last-child', '#purse', '#cheeks b', '#count', '#houses', '.who']) await inReach(what);
    await press(page, hasTouch, await tile(page, 7, 5));
    for (const what of ['.better', '.better:nth-of-type(3)', '.away', '.close', '#in']) await inReach(what);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
