import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  await page.goto('./');
});

test.afterEach(() => expect(problems).toEqual([]));

const ROOM = [
  'Look out of the window',
  'Change the tree lights',
  'Strike the clock',
  'Pet Soot the cat',
  'Feel the lumpy stocking',
  'Put a log on the fire',
  'Toss a biscuit from the jar',
  'Take a cookie',
  'Pet Pudding the dog',
  'Pet Nutmeg the cat',
  'Pet Fig the dog',
  'Roll the yarn',
];
const thing = (page: Page, name: string) => page.getByRole('button', { name });
const caption = (page: Page) => page.locator('#caption');
/** Where the room is under the camera, as the browser sees it. */
const camera = (page: Page) => page.locator('#spots').evaluate((spots) => spots.getBoundingClientRect().x);

test('the fire burns', async ({ page }) => {
  const picture = () => page.locator('#room').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/jpeg', 0.3));
  const before = await picture();
  await expect.poll(async () => (await picture()) !== before).toBe(true);
});

test('a pet can be petted with a click or a tap', async ({ page, hasTouch }) => {
  for (const name of ['Pet Nutmeg the cat', 'Pet Soot the cat', 'Put a log on the fire']) {
    const target = thing(page, name);
    await (hasTouch ? target.tap() : target.click());
  }
  await expect(page.locator('#tally')).toHaveText('3 of 12 bulbs lit');
});

test('everything in the room lights a bulb, and then the panda comes down', async ({ page }) => {
  // Through the keyboard, which also reaches what a narrow screen has to turn to.
  for (const [i, name] of ROOM.entries()) {
    await thing(page, name).focus();
    await page.keyboard.press('Enter');
    await expect(caption(page)).toHaveClass(/shown/);
    if (i < ROOM.length - 1) await expect(page.locator('#tally')).toHaveText(`${i + 1} of 12 bulbs lit`);
  }
  await expect(page.locator('#tally')).toHaveText('Every bulb is lit');
  await expect(caption(page)).toContainText('climbs down', { timeout: 10_000 });

  await page.reload();
  await expect(page.locator('#tally')).toHaveText('Every bulb is lit');
  await thing(page, 'Look at the painting').click();
  await expect(page.locator('#tally')).toHaveText('0 of 12 bulbs lit');
  await page.reload();
  await expect(page.locator('#tally')).toHaveText('0 of 12 bulbs lit');
});

test('the cookies run out, and more are baked', async ({ page }) => {
  const plate = thing(page, 'Take a cookie');
  await plate.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
  await expect(caption(page)).toHaveText('Somebody is baking more.');
  await expect
    .poll(async () => {
      await page.keyboard.press('Enter');
      return caption(page).textContent();
    }, { timeout: 20_000, intervals: [1000] })
    .not.toBe('Somebody is baking more.');
});

test('a fourth log is one too many', async ({ page }) => {
  await thing(page, 'Put a log on the fire').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
  await expect(caption(page)).toContainText('Wrong chimney');
});

test('only the room is left when nobody touches anything', async ({ page }) => {
  await expect(page.locator('body')).toHaveClass(/idle/, { timeout: 15_000 });
  await expect(page.locator('#controls')).toHaveCSS('opacity', '0');
  await page.mouse.move(200, 200);
  await page.mouse.move(210, 210);
  await expect(page.locator('body')).not.toHaveClass(/idle/);
});

test('a narrow screen can look around the room by dragging', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const before = await camera(page);
  await page.mouse.move(300, 560);
  await page.mouse.down();
  await page.mouse.move(60, 560, { steps: 6 });
  await page.mouse.up();
  expect(await camera(page)).toBeLessThan(before - 150);
  // The drag began and ended on pets, and petted neither.
  await expect(page.locator('#tally')).toHaveText('0 of 12 bulbs lit');
});

test('remembers that the sound is off', async ({ page }) => {
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('m');
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('goes back to the home page', async ({ page }) => {
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page).toHaveTitle('Holiday fun');
});

test('keeps its words on every screen', async ({ page }) => {
  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 820, height: 1180 },
    { width: 2560, height: 1080 },
  ]) {
    await page.setViewportSize(size);
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll('h1, header p, #controls, #controls > *')]
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight;
        })
        .map((element) => element.id || element.tagName),
    );
    expect(cut, `at ${size.width}`).toEqual([]);
  }
});

test('works with reduced motion and without storage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  await thing(page, 'Pet Nutmeg the cat').click();
  await expect(page.locator('#tally')).toHaveText('1 of 12 bulbs lit');
});

test('a tap on faded controls only brings them back', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'A mouse brings them back by moving.');
  await expect(page.locator('body')).toHaveClass(/idle/, { timeout: 15_000 });
  const sound = page.getByRole('button', { name: 'Sound' });
  const box = (await sound.boundingBox())!;
  const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await tap();
  await expect(page.locator('body')).not.toHaveClass(/idle/);
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await tap();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('the title keeps clear of the bulb count on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  const title = (await page.locator('h1').boundingBox())!;
  const tally = (await page.locator('#tally').boundingBox())!;
  expect(title.x + title.width).toBeLessThanOrEqual(tally.x);
});
