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

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const strokes = (page: Page) => page.locator('#strokes');
const caption = (page: Page) => page.locator('#caption');
const saved = async (page: Page) => JSON.parse((await page.evaluate(() => localStorage.getItem('par-three:card')))!) as { best: number[]; round: number; playing: { scores: number[][] } | null };
const save = async (page: Page, card: object) => {
  await page.evaluate((text) => localStorage.setItem('par-three:card', text), JSON.stringify(card));
  await page.reload();
};

/** Pull back from the middle of the screen, and let go. */
async function putt(page: Page, dx: number, dy: number): Promise<void> {
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.mouse.move(width / 2 - dx, height / 2 - dy, { steps: 5 });
  await page.mouse.up();
}
/** Towards the cup, whichever way up the course is. */
async function forward(page: Page, length: number): Promise<void> {
  const { width, height } = page.viewportSize()!;
  await (height > width ? putt(page, 0, -length) : putt(page, length, 0));
}

test('putts by pulling back, and changes its mind', async ({ page }) => {
  await button(page, /The Pear Tree/).click();
  await expect(strokes(page)).toHaveText('Par 3');
  await expect(caption(page)).toContainText('Pull back anywhere');
  await page.waitForTimeout(400);
  await forward(page, 2);
  await expect(strokes(page)).toHaveText('Par 3');
  await forward(page, 60);
  await expect(strokes(page)).toHaveText('1 stroke');
  await button(page, 'Clubhouse').click();
  await expect(page.getByRole('heading', { name: 'A Partridge in a Par Three' })).toBeFocused();
});

test('plays the easy one, and gives the card', async ({ page }) => {
  await save(page, { best: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0], round: 0, playing: null });
  await button(page, /The Nineteenth Hole/).click();
  await page.waitForTimeout(400);
  await forward(page, 100);
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#result')).toBeFocused();
  expect((await saved(page)).best[12]).toBeGreaterThan(0);
  await button(page, 'Play it again').click();
  await expect(strokes(page)).toHaveText('Par 1');
});

test('takes turns, picks up after eight, and carries on after a reload', async ({ page }) => {
  test.setTimeout(120_000);
  await page.getByRole('radio', { name: '2' }).check({ force: true });
  await button(page, 'Play a round').click();
  await expect(strokes(page)).toHaveText('Yellow: Par 3');
  // Small taps from the keyboard, until the partridge has seen enough.
  const course = page.locator('#course');
  await expect(course).toBeFocused();
  await page.waitForTimeout(400);
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowDown');
  await expect(async () => {
    await page.keyboard.press('Space');
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 80_000 });
  await expect(page.locator('#result')).toHaveText('Yellow: Picked up');
  await button(page, 'Pink’s turn').click();
  await expect(strokes(page)).toHaveText('Pink: Par 3');
  await page.reload();
  await button(page, 'Carry on from hole 1').click();
  await expect(strokes(page)).toHaveText('Pink: Par 3');
  expect((await saved(page)).playing!.scores).toEqual([[8], []]);
});

test('ends a round, and says so on the home page', async ({ page }) => {
  test.setTimeout(90_000);
  await save(page, { best: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0], round: 0, playing: { scores: [[2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]] } });
  await button(page, 'Carry on from hole 12').click();
  await page.waitForTimeout(400);
  await expect(async () => {
    await forward(page, 55);
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 900 });
  }).toPass({ timeout: 70_000 });
  await expect(page.locator('#result')).toContainText('Round in');
  await expect(button(page, 'To the nineteenth hole')).toBeVisible();
  const { round } = await saved(page);
  expect(round).toBeGreaterThan(22);
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'A Partridge in a Par Three' })).toContainText(`Best round: ${round}`);
});

test('the partridge does it in one', async ({ page }) => {
  test.setTimeout(90_000);
  await save(page, { best: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0], round: 0, playing: null });
  await button(page, /The Pear Tree/).click();
  await page.waitForTimeout(400);
  await expect(async () => {
    await forward(page, 3 + Math.random() * 200);
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 900 });
  }).toPass({ timeout: 60_000 });
  const show = button(page, 'Watch the partridge do it in one');
  test.skip(await show.isHidden(), 'Done in one by accident');
  await show.click();
  await expect(strokes(page)).toHaveText('The partridge');
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 20_000 });
});

test('every hole opens on every screen, with its words in sight', async ({ page }) => {
  test.setTimeout(90_000);
  await save(page, { best: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0], round: 0, playing: null });
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 412, height: 732 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `clubhouse at ${size.width}`).toBeLessThanOrEqual(0);
    for (const name of [/The Pear Tree/, /Pass the Parcel/, /Leap of Faith/]) {
      await button(page, name).click();
      const found = await page.evaluate(() => {
        const box = (id: string) => document.getElementById(id)!.getBoundingClientRect();
        const out = ['sign', 'caption', 'strokes', 'leave', 'corner'].filter((id) => {
          const { left, right, top, bottom } = box(id);
          return left < 0 || right > innerWidth + 0.5 || top < 0 || bottom > innerHeight + 0.5;
        });
        const [sign, corner, foot, green] = [box('sign'), box('corner'), box('foot'), box('green')];
        const clash = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        return { out, clash: clash(sign, corner) || clash(sign, foot) || clash(green, foot), small: green.width < 180 || green.height < 180 };
      });
      expect(found, `${name.source} at ${size.width}`).toEqual({ out: [], clash: false, small: false });
      await button(page, 'Clubhouse').click();
    }
  }
});

test('keeps the score of somebody who leaves while the gallery cheers', async ({ page }) => {
  await save(page, { best: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0], round: 0, playing: null });
  await button(page, /The Nineteenth Hole/).click();
  await page.waitForTimeout(400);
  await forward(page, 100);
  await expect(caption(page)).toContainText(/cocoa|mug/i, { timeout: 20_000 });
  await button(page, 'Clubhouse').click();
  await expect(page.locator('#holes li').last()).toContainText(/In one|Best/);
  expect((await saved(page)).best[12]).toBeGreaterThan(0);
});

test('goes home', async ({ page }) => {
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page).toHaveTitle('Holiday fun');
});

test('works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  await button(page, 'Play a round').click();
  await expect(strokes(page)).toHaveText('Par 3');
});
