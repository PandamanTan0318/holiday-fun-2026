import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];
test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  // Turning and pouring are quicker without the show.
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(problems).toEqual([]));

const SAVED_AS = 'tin-omens:almanac';
const KEPT = ['key', 'heart', 'boot', 'fish', 'bell', 'boat', 'guitar', 'crown', 'moose', 'teapot', 'house', 'cat'];
async function open(page: Page, kept: readonly string[] = [], rest: object = {}): Promise<void> {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
  }, [SAVED_AS, JSON.stringify({ kept, ...rest })]);
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
}
const body = (page: Page) => page.locator('body');
async function press(page: Page, name: string | RegExp): Promise<void> {
  const button = page.locator('#actions').getByRole('button', { name });
  await button.waitFor();
  // A button that has only just turned up ignores a press.
  await page.waitForTimeout(350);
  await button.click();
}
const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as { kept: string[]; last: string | null; found: string[]; years: number }, SAVED_AS);

async function pour(page: Page, name: string): Promise<void> {
  await press(page, `Pour ${name}`);
  await expect(body(page)).toHaveAttribute('data-stage', 'look', { timeout: 40000 });
}
/** Keep asking until she’s turned it all the way. */
async function ask(page: Page): Promise<void> {
  await expect(async () => {
    if ((await body(page).getAttribute('data-stage')) === 'look') await page.locator('#actions button').first().click({ timeout: 5000 });
    await expect(body(page)).toHaveAttribute('data-stage', 'found', { timeout: 1000 });
  }).toPass({ timeout: 60000, intervals: [50] });
}

test('January, turned by hand until it’s something', async ({ page }) => {
  test.slow();
  await open(page);
  await expect(page.getByRole('heading', { name: 'Tin Omens' })).toBeVisible();
  await press(page, 'Sit down');
  await pour(page, 'January');
  // It only needs turning one way, so go round until something turns up.
  const { x, y, width, height } = (await page.locator('#table').boundingBox())!;
  await expect(async () => {
    if ((await body(page).getAttribute('data-stage')) === 'look') {
      await page.mouse.move(x + width * 0.3, y + height * 0.6);
      await page.mouse.down();
      await page.mouse.move(x + width * 0.3 + 60, y + height * 0.6, { steps: 15 });
      await page.mouse.up();
    }
    await expect(body(page)).toHaveAttribute('data-stage', 'found', { timeout: 200 });
  }).toPass({ timeout: 60000, intervals: [50] });
  await expect(page.locator('#speech')).toContainText(/A (duck|key)\./);
  const [first] = (await saved(page)).found;
  await press(page, 'See what else it is');
  await ask(page);
  expect((await saved(page)).found.sort()).toEqual(['duck', 'key']);
  // Now there are two to pick from.
  await press(page, 'Keep the duck');
  await expect(page.getByRole('button', { name: 'Pour February' })).toBeVisible();
  expect((await saved(page)).kept).toEqual(['duck']);
  expect(['duck', 'key']).toContain(first);

  await page.reload();
  await press(page, 'Carry on with February');
  await expect(page.locator('#month')).toContainText('Helmikuu');
});

test('from the keyboard, and the sound stays off', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  test.slow();
  await open(page, KEPT.slice(0, 1));
  await page.getByRole('button', { name: 'Sound' }).click();
  await page.locator('#actions button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Pour February' })).toBeFocused();
  await page.waitForTimeout(350);
  await page.keyboard.press('Enter');
  await expect(body(page)).toHaveAttribute('data-stage', 'look', { timeout: 40000 });
  await expect(async () => {
    if ((await body(page).getAttribute('data-stage')) === 'look') await page.keyboard.press('ArrowRight');
    await expect(body(page)).toHaveAttribute('data-stage', 'found', { timeout: 30 });
  }).toPass({ timeout: 60000, intervals: [10] });
  await expect(page.locator('#speech')).toContainText(/A (heart|coffee pot)\./);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
});

test('December, then Mummo’s, then the whole year', async ({ page }) => {
  test.slow();
  await open(page, KEPT.slice(0, 11));
  await press(page, 'Carry on with December');
  await pour(page, 'December');
  await ask(page);
  await press(page, /^Keep the/);
  await expect(page.locator('#speech')).toContainText('one left in the box');
  await pour(page, 'Mummo’s');
  await ask(page);
  await press(page, 'See what else it is');
  await ask(page);
  await press(page, 'Tell her it’s a chair');
  await expect(page.locator('#speech')).toContainText('You know where the chair is.');
  await press(page, 'Open the almanac');
  const almanac = page.getByRole('dialog');
  await expect(almanac.getByRole('listitem')).toHaveCount(12);
  await expect(almanac).toContainText('Somebody comes and sits with Mummo. It’s you.');
  await expect(almanac).toContainText('The key fits.');
  await almanac.getByRole('button', { name: 'Another year' }).click();
  await expect(page.getByRole('button', { name: 'Pour January' })).toBeVisible();
  expect(await saved(page)).toMatchObject({ kept: [], last: null, years: 1 });
});

test('fits every screen, whatever Mummo has to say', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes are set here');
  test.slow();
  await open(page, KEPT.slice(0, 6));
  const fits = (at: string) =>
    expect.poll(() => page.evaluate(() => {
      const edge = document.querySelector('#table-edge')!.getBoundingClientRect();
      return ['#speech', '#actions'].filter((part) => {
        const box = document.querySelector(part)!.getBoundingClientRect();
        return box.height > 0 && (box.top < edge.top + 10 || box.bottom > edge.bottom || box.left < 0 || box.right > innerWidth);
      });
    }), { message: at }).toEqual([]);
  const sizes = [[320, 568], [390, 844], [568, 320], [844, 390], [768, 1024], [1920, 1080]] as const;
  const everywhere = async (when: string) => {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await fits(`${when} at ${width}x${height}`);
    }
    await page.setViewportSize({ width: 640, height: 480 });
  };
  await everywhere('title');
  await press(page, 'Carry on with July');
  await everywhere('waiting');
  await pour(page, 'July');
  await ask(page);
  await press(page, 'See what else it is');
  await ask(page);
  await everywhere('found');
});
