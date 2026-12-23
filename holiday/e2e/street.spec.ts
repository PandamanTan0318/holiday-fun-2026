import { expect, test, type Page } from '@playwright/test';
import { decodeSong } from '../src/share';
import { DARK, type Song } from '../src/song';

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

/** The street as the page last saved it. */
async function street(page: Page): Promise<Song | null> {
  const saved = await page.evaluate(() => localStorage.getItem('singing-street:song'));
  return saved === null ? null : decodeSong(saved.split(' ')[1] ?? '');
}

const lights = async (page: Page): Promise<number> => (await street(page))?.cells.filter((cell) => cell !== DARK).length ?? -1;

test('plays and pauses with the button and the space bar', async ({ page }) => {
  const play = page.locator('#play');
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#street').focus();
  await page.keyboard.press('Space');
  await expect(play).toHaveAttribute('aria-pressed', 'false');
});

test('draws a moving street while a carol plays', async ({ page }) => {
  const picture = (): Promise<string> => page.locator('#street').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  await page.locator('#play').click();
  const before = await picture();
  await expect.poll(async () => (await picture()) !== before).toBe(true);
});

test('lights a window with a click or a tap, and undoes it', async ({ page, hasTouch }) => {
  await page.locator('#dark').click();
  await expect.poll(() => lights(page)).toBe(0);
  const size = page.viewportSize()!;
  const spot = { x: Math.round(size.width / 2), y: Math.round(size.height * 0.45) };
  if (hasTouch) await page.touchscreen.tap(spot.x, spot.y);
  else await page.mouse.click(spot.x, spot.y);
  await expect.poll(() => lights(page)).toBe(1);
  await page.locator('#undo').click();
  await expect.poll(() => lights(page)).toBe(0);
  await page.locator('#undo').click();
  await expect.poll(() => lights(page)).toBeGreaterThan(20);
});

test('can be played from the keyboard alone', async ({ page }) => {
  await page.locator('#dark').click();
  await page.locator('#street').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('#cursor')).toContainText('singing');
  await page.keyboard.press('h');
  await expect(page.locator('#cursor')).toContainText('party hat');
  expect(await lights(page)).toBe(1);
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
  await expect(page.locator('#cursor')).toContainText('Closed shop');
  await page.keyboard.press('Enter');
  await expect(page.locator('#cursor')).toContainText('Bakery');
});

test('switches carols and singers while playing', async ({ page }) => {
  await page.locator('#play').click();
  for (const value of ['1', '5', '7']) {
    await page.locator('#song').selectOption(value);
    await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'true');
  }
  for (const voice of ['Bells', 'Music box', 'Cats']) {
    await page.getByRole('radio', { name: voice }).check({ force: true });
    await page.waitForTimeout(250);
  }
  expect((await street(page))?.bars).toBe(16);
});

test('writes a new carol, and a link brings it back elsewhere', async ({ page, browser }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
  });
  await page.locator('#write').click();
  await page.locator('#share').click();
  await expect.poll(() => page.url()).toContain('#carol=');
  const written = await street(page);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(page.url());
  await expect(visitor.locator('#song')).toHaveValue('own');
  const shared = decodeSong(new URL(visitor.url()).hash.slice('#carol='.length));
  expect(shared).toEqual(written);
  await visitor.context().close();
});

test('remembers the street on the next visit', async ({ page }) => {
  await page.locator('#song').selectOption('6');
  await page.reload();
  await expect(page.locator('#song')).toHaveValue('6');
});

test('fits the screen without scrolling', async ({ page }) => {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return [root.scrollWidth - root.clientWidth, root.scrollHeight - root.clientHeight];
  });
  expect(overflow).toEqual([0, 0]);
});

test('has room for every control on a small phone held sideways', async ({ page }) => {
  for (const size of [{ width: 568, height: 320 }, { width: 667, height: 375 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    const cramped = await page.evaluate(() =>
      [...document.querySelectorAll('#play, #song, #voices label, .actions button')]
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.width < 34 || box.height < 38 || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight || part.scrollWidth > part.clientWidth + 1;
        })
        .map((part) => part.id || part.textContent),
    );
    expect(cramped, `at ${size.width}`).toEqual([]);
    expect((await page.locator('#song').boundingBox())!.width, `at ${size.width}`).toBeGreaterThan(90);
  }
});

test('hands the keyboard back to the street after the last undo', async ({ page }) => {
  await page.locator('#dark').click();
  await page.locator('#undo').press('Enter');
  await expect(page.locator('#undo')).toBeDisabled();
  await expect(page.locator('#street')).toBeFocused();
});
