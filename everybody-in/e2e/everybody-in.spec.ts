import { expect, test, type Page } from '@playwright/test';
import { PICTURES, type Who } from '../src/family';
import { put, solve, type Places } from '../src/places';

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});
test.afterEach(() => expect(problems).toEqual([]));

const SAVED_AS = 'everybody-in:album';
const WAYS = PICTURES.map((picture) => solve(picture)[0]!);
const label = (who: Who): string => (who === 'dog' ? 'Dog' : who === 'jean' ? 'You' : who.charAt(0).toUpperCase() + who.slice(1));

/** Start with so many already in the album. */
async function open(page: Page, taken = 0): Promise<void> {
  const album = Object.fromEntries(PICTURES.slice(0, taken).map(({ year }, i) => [year, { places: WAYS[i], shut: [] }]));
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
  }, [SAVED_AS, JSON.stringify(album)]);
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
}
const body = (page: Page) => page.locator('body');
const token = (page: Page, who: Who) => page.locator('#queue').getByRole('button', { name: label(who), exact: true });
const spot = (page: Page, i: number) => page.locator('#spots button').nth(i);
async function press(page: Page, name: string): Promise<void> {
  const button = page.locator('#actions').getByRole('button', { name });
  await button.waitFor();
  // A button that has only just turned up ignores a press.
  await page.waitForTimeout(300);
  await button.click();
}
async function place(page: Page, places: Places): Promise<void> {
  for (const [i, who] of places.entries()) if (who) {
    await token(page, who).click();
    await spot(page, i).click();
  }
}

test('1956, with one swap, and into the album', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { name: 'Everybody In' })).toBeVisible();
  await press(page, 'Start in 1956');
  const [picture, way] = [PICTURES[0]!, WAYS[0]!];
  // Dad goes where Vic should be.
  const wrong = put(way, 'dad', way.indexOf('vic'));
  await place(page, wrong);
  await expect(page.getByRole('button', { name: /Dad, not happy/ })).toBeVisible();
  await page.getByRole('button', { name: /Dad, not happy/ }).click();
  await expect(page.locator('#words .cross')).toContainText('I’ll stand');
  await spot(page, way.indexOf('dad')).click();
  await expect(page.locator('#spots .cross')).toHaveCount(0);
  await press(page, 'Say cheese');
  await press(page, 'Press');
  await expect(body(page)).toHaveAttribute('data-stage', 'look');
  await press(page, 'Put it in the album');
  await expect(page.locator('#year')).toHaveText('1966');
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as Record<string, { places: Places }>, SAVED_AS);
  expect(saved[picture.year]!.places).toEqual(way);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Carry on in 1966' })).toBeVisible();
});

test('people can be carried, swapped and sent away', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Mouse');
  await open(page);
  await press(page, 'Start in 1956');
  const carry = async (from: ReturnType<typeof spot>, to: { x: number; y: number }) => {
    const box = (await from.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
  };
  const middle = async (i: number) => {
    const { x, y, width, height } = (await spot(page, i).boundingBox())!;
    return { x: x + width / 2, y: y + height / 2 };
  };
  await carry(token(page, 'nan'), await middle(0));
  await expect(spot(page, 0)).toHaveAccessibleName(/Nan, not happy/);
  await carry(token(page, 'dad'), await middle(2));
  await carry(spot(page, 0), await middle(2));
  await expect(spot(page, 2)).toHaveAccessibleName(/Nan$/);
  await expect(spot(page, 0)).toHaveAccessibleName(/Dad$/);
  const { x, y } = (await page.locator('#queue').boundingBox())!;
  await carry(spot(page, 0), { x: x + 20, y: y + 20 });
  await expect(token(page, 'dad')).toBeVisible();
  await expect(page.locator('#carried')).toHaveCount(0);
});

test('letting go of somebody halfway leaves nothing behind', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Mouse');
  await open(page);
  await press(page, 'Start in 1956');
  const { x, y } = (await token(page, 'nan').boundingBox())!;
  await page.mouse.move(x + 20, y + 20);
  await page.mouse.down();
  await page.mouse.move(x - 200, y - 100, { steps: 4 });
  await expect(page.locator('#carried')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#carried')).toHaveCount(0);
  await page.mouse.up();
  await expect(token(page, 'nan')).toBeVisible();
  // The keyboard still works after a drag, and an arrangement survives a look at the album.
  await token(page, 'nan').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(spot(page, 0)).toHaveAccessibleName(/Nan/);
  await page.getByRole('button', { name: 'The album' }).click();
  await page.getByRole('button', { name: '1956. Not taken yet.' }).click();
  await expect(spot(page, 0)).toHaveAccessibleName(/Nan/);
});

test('all from the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  await open(page);
  await page.locator('#actions button').focus();
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('#queue button').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#spots .empty').first()).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('button', { name: 'Say cheese' })).toBeFocused();
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Press' })).toBeFocused();
});

test('2026: they’ve left a gap', async ({ page }) => {
  test.slow();
  await open(page, 7);
  await press(page, 'Carry on in 2026');
  const way = WAYS[7]!;
  await place(page, way);
  await press(page, 'Start the timer');
  await expect(page.locator('#words')).toContainText('Get in!');
  await spot(page, way.indexOf(null)).click();
  await press(page, 'Start the timer');
  await expect(body(page)).toHaveAttribute('data-stage', 'look', { timeout: 40000 });
  await expect(page.locator('#words')).toContainText('That’s everybody.');
  await press(page, 'Put it in the album');
  const album = page.getByRole('dialog');
  await expect(album.getByRole('listitem')).toHaveCount(8);
  await expect(album).toContainText('in all eight');
  await album.getByRole('button', { name: 'Look in the mirror' }).click();
  await expect(album).toContainText('You were in every one of them.');
  await expect(album).toContainText('You, 12.');
});

test('2026, carrying everybody, and then tapping the gap', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Mouse');
  await open(page, 7);
  await press(page, 'Carry on in 2026');
  for (const [i, who] of WAYS[7]!.entries()) if (who) {
    const [from, over] = [(await token(page, who).boundingBox())!, (await spot(page, i).boundingBox())!];
    await page.mouse.move(from.x + 20, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(over.x + over.width / 2, over.y + over.height / 2, { steps: 4 });
    await page.mouse.up();
  }
  await press(page, 'Start the timer');
  const gap = spot(page, WAYS[7]!.indexOf(null));
  await gap.click();
  await expect(gap).toHaveAccessibleName(/You/);
});

test('somebody small at the back can still be picked up', async ({ page }) => {
  await open(page, 1);
  await press(page, 'Carry on in 1966');
  await token(page, 'gary').click();
  await spot(page, 1).click();
  await spot(page, 1).click();
  await expect(spot(page, 1)).toHaveClass(/chosen/);
});

test('fits every screen, however much they want', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes are set here');
  await open(page, 3);
  await press(page, 'Carry on in 1986');
  const sizes = [[320, 568], [390, 844], [390, 664], [568, 320], [844, 390], [1093, 500], [768, 1024], [1920, 1080]] as const;
  for (const who of [null, 'dad', 'susan'] as const) {
    if (who) await token(page, who).click();
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const out = await page.evaluate(() =>
        ['#frame', 'header', '#queue', '#actions'].filter((part) => {
          const box = document.querySelector(part)!.getBoundingClientRect();
          return box.top < 0 || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight;
        }));
      expect(out, `${who} at ${width}x${height}`).toEqual([]);
    }
    await page.setViewportSize({ width: 1024, height: 768 });
  }
});
