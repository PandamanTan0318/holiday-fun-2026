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

/** Change the night that is saved, and carry on with it. */
async function carryOn(page: Page, change: (night: { candle: number; visit: { who: string; frost: number; wisps: number; hand: { key: number; id: string; better: boolean }[] } }) => void): Promise<void> {
  const text = (await page.evaluate(() => localStorage.getItem('more-of-gravy:night')))!;
  const night = JSON.parse(text) as Parameters<typeof change>[0];
  // Miss Frine would correct every third card.
  night.visit.who = 'pinch';
  change(night);
  await page.evaluate((saved) => localStorage.setItem('more-of-gravy:night', saved), JSON.stringify(night));
  await page.reload();
  await page.getByRole('button', { name: /^Carry on/ }).click();
}
async function setOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Go haunting' }).click();
  await page.getByRole('button', { name: /Christmas Past/ }).click();
  await page.locator('.call').first().click();
  await expect(page.locator('#visit')).toBeVisible();
}
const card = (id: string, key: number) => ({ key, id, better: false });
const frost = (page: Page) => page.locator('.frosty b');

test('frightens, is kind, and gets a miser to thaw', async ({ page, hasTouch }) => {
  await setOut(page);
  await carryOn(page, (night) => {
    night.visit.frost = 16;
    night.visit.hand = [card('rattle', 901), card('word', 902), card('word', 903), card('hands', 904)];
  });
  const play = async (name: RegExp) => {
    const one = page.locator('#hand').getByRole('button', { name }).first();
    if (!hasTouch) return one.click({ position: { x: 16, y: 70 } });
    await one.tap({ position: { x: 16, y: 70 } });
    await expect(one).toHaveClass(/lifted/);
    await expect(frost(page)).toContainText(/^Frost \d+/);
    await one.tap({ position: { x: 16, y: 70 } });
  };
  await play(/Rattle the Chain/);
  await expect(page.locator('.frighty b')).toContainText('Fright 3');
  await expect(page.locator('#hand').getByRole('button', { name: /A Kind Word.*Warm 8/ })).toHaveCount(2);
  await play(/A Kind Word/);
  await expect(frost(page)).toContainText('Frost 8 of');
  await play(/A Kind Word/);
  await page.getByRole('button', { name: 'Leave quietly' }).click();
  await expect(page.getByRole('heading', { name: /thawed$/ })).toBeFocused();
  await page.locator('.offers .card').first().click();
  await page.getByRole('button', { name: /Rest under a lamp/ }).click();
  await expect(page.locator('.call')).toHaveCount(2);
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page.locator('#more-of-gravy .note')).toHaveText('1 of 11 hearts thawed');
});

test('plays from the keyboard, and gets rid of a nuisance', async ({ page }) => {
  await setOut(page);
  await carryOn(page, (night) => (night.visit.hand = [card('humbug', 901), card('hands', 902)]));
  await page.keyboard.press('1');
  await expect(page.locator('#hand .card')).toHaveCount(1);
  await expect(page.locator('#hand .card')).toBeFocused();
  await page.keyboard.press('1');
  await expect(page.locator('#mine .shelter')).toContainText('5');
  await page.keyboard.press('e');
  await expect(page.locator('#hand .card')).toHaveCount(5);
  await expect(page.locator('#mine .shelter')).toHaveCount(0);
});

test('ends when the candle goes out, and only once it has been seen', async ({ page }) => {
  await setOut(page);
  await carryOn(page, (night) => (night.candle = 1));
  await page.locator('#end').dblclick();
  await expect(page.getByRole('button', { name: 'Drift off' })).toBeVisible();
  await page.getByRole('button', { name: 'Drift off' }).click();
  await expect(page.getByRole('heading', { name: 'Your candle’s out' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Go haunting' })).toBeVisible();
});

test('shows the same numbers as it plays by, however quickly it is played', async ({ page }) => {
  await setOut(page);
  await carryOn(page, (night) => {
    night.visit.frost = 40;
    night.visit.hand = [card('word', 901), card('word', 902), card('word', 903), card('hands', 904)];
  });
  for (let i = 0; i < 3; i++) await page.keyboard.press('1');
  await expect(frost(page)).toContainText('Frost 25 of');
  await page.waitForTimeout(500);
  await expect(frost(page)).toContainText('Frost 25 of');
});

test('leaves a newer night in another tab alone', async ({ page, context }) => {
  await setOut(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole('button', { name: 'New night' }).click();
  await other.getByRole('button', { name: /Yet to Come/ }).click();
  const saved = () => other.evaluate(() => localStorage.getItem('more-of-gravy:night'));
  const before = await saved();
  await page.keyboard.press('e');
  await expect(page.locator('#hand .card')).toHaveCount(5);
  expect(await saved()).toBe(before);
});

test('does not wind a night back from a tab that has fallen behind', async ({ page, context }) => {
  await setOut(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole('button', { name: /^Carry on/ }).click();
  await expect(other.locator('#hand .card')).toHaveCount(5);
  await page.keyboard.press('e');
  const saved = () => page.evaluate(() => localStorage.getItem('more-of-gravy:night'));
  const before = await saved();
  await other.keyboard.press('1');
  expect(await saved()).toBe(before);
});

for (const [width, height] of [[320, 640], [568, 320], [375, 667], [1024, 600]] as const) {
  test(`keeps everything in reach at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await setOut(page);
    const { frost: full } = await page.evaluate(() => (JSON.parse(localStorage.getItem('more-of-gravy:night')!) as { visit: { frost: number } }).visit);
    await carryOn(page, (night) => {
      Object.assign(night.visit, { frost: full - 1, doubt: 7, homesick: 3, cross: 2, drowsy: 2, hauntings: { road: 2, carols: 3, hood: 2, robe: 4 } });
      night.visit.hand = Array.from({ length: 10 }, (_, i) => card('children', 900 + i));
    });
    for (const what of ['#next', '#end', '#hand .card:last-child', '#mine .candle']) {
      const seen = await page.locator(what).evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const middle = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return left >= -1 && right <= innerWidth + 1 && top >= 0 && bottom <= innerHeight + 12 && !!middle && element.contains(middle);
      });
      expect(seen, what).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
