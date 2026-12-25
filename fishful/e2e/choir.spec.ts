import { expect, test, type Page } from '@playwright/test';
import { FISH } from '../src/fish';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

const all = FISH.map(({ id }) => id);
async function visit(page: Page, many = 0, relics: string[] = ['board', 'plate', 'candles', 'cock', 'pipe', 'bell']): Promise<void> {
  await page.addInitScript((kept) => {
    if (!localStorage.getItem('fishful:choir')) localStorage.setItem('fishful:choir', kept);
  }, JSON.stringify({ choir: all.slice(0, many), relics }));
  await page.goto('./');
  await page.locator('#go').click();
}
const deep = async (page: Page): Promise<number> => parseInt((await page.locator('#depth').textContent())!);
async function lower(page: Page, metres: number): Promise<void> {
  await page.keyboard.down('ArrowDown');
  await expect.poll(() => deep(page), { intervals: [30], timeout: 20_000 }).toBeGreaterThanOrEqual(metres);
  await page.keyboard.up('ArrowDown');
}
/** Reels in with the space bar from inside the page, letting go whenever it says to. */
const land = (page: Page): Promise<void> =>
  page.evaluate(() => new Promise<void>((done) => {
    const reel = document.querySelector<HTMLElement>('#reel')!;
    let down = false;
    const press = (want: boolean) => {
      if (want !== down) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(want ? 'keydown' : 'keyup', { key: ' ', bubbles: true, cancelable: true }));
      down = want;
    };
    const watch = () => {
      if (document.querySelector<HTMLDialogElement>('#card')!.open) return press(false), done();
      press(!reel.hidden && !reel.hasAttribute('data-pull'));
      requestAnimationFrame(watch);
    };
    watch();
  }));

test('Minnie hears her tune, and joins the choir', async ({ page }) => {
  test.slow();
  await visit(page);
  await lower(page, 2);
  await expect(page.locator('#tune')).toContainText('Somebody’s singing', { timeout: 15_000 });
  await page.locator('#notes button').nth(2).click();
  await page.locator('#notes button').nth(3).click();
  await expect(page.locator('#reel')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#reel')).toBeFocused();
  await land(page);
  await expect(page.locator('#who')).toHaveText('Minnie');
  await page.waitForTimeout(400);
  await page.locator('#done').click();
  await expect(page.locator('#count')).toHaveText('1/16');
  await page.reload();
  await expect(page.locator('#go')).toHaveText('Back out on the ice');
});

test('the space bar reels, even after a look at the book', async ({ page }) => {
  test.slow();
  await visit(page);
  await lower(page, 2);
  await page.locator('#choir').click();
  await expect(page.locator('#booked')).toHaveText('The choir of St Swithin’s, 0 of 16');
  await page.keyboard.press('Escape');
  await page.keyboard.press('3');
  await page.keyboard.press('4');
  await expect(page.locator('#reel')).toBeFocused({ timeout: 15_000 });
});

test('the line stops where it stops, and a bit of the church is on it', async ({ page }) => {
  test.slow();
  await visit(page, 0, []);
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#who')).toHaveText('The hymn board', { timeout: 20_000 });
  await page.keyboard.up('ArrowDown');
  await page.keyboard.press('Escape');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#says')).toContainText('That’s all the line there is', { timeout: 20_000 });
  await page.keyboard.up('ArrowDown');
  expect(await deep(page)).toBe(14);
});

test('one hand letting go doesn’t let go for the other', async ({ page }) => {
  await visit(page);
  await page.keyboard.down('ArrowDown');
  await page.keyboard.down('ArrowUp');
  await page.keyboard.up('ArrowUp');
  await expect.poll(() => deep(page), { timeout: 15_000 }).toBeGreaterThan(5);
  await page.keyboard.up('ArrowDown');
});

test('whoever’s been found can be heard so far, and a double tap doesn’t skip it', async ({ page }) => {
  await visit(page, 5);
  await page.locator('#choir').click();
  await expect(page.locator('#seats canvas')).toHaveCount(5);
  await page.waitForTimeout(400);
  await page.locator('#hear').dblclick();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'church');
  await expect(page.locator('#lyric')).toHaveText('O come, let us adore him,', { timeout: 15_000 });
  await page.locator('#leave').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'lake');
});

test('all sixteen sing it to the end, and can be let go again', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await visit(page, 16);
  await expect(page.locator('#says')).toContainText('in the book');
  await page.locator('#choir').click();
  await page.clock.runFor(500);
  await page.locator('#hear').click();
  await page.clock.runFor(6000);
  await expect(page.locator('#lyric')).toHaveText('O come, all ye faithful,');
  // A tenth of a second to a frame, so as not to draw the whole carol.
  const words = page.locator('#lyric');
  for (let i = 0; i < 700 && !(await words.textContent())!.startsWith('Midnight'); i++) await page.clock.fastForward(100);
  await expect(words).toContainText('Midnight');
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('fishful:choir')!) as { sung: boolean }).sung)).toBe(true);
  await page.locator('#leave').click();
  await page.locator('#choir').click();
  await page.clock.runFor(500);
  await page.locator('#release').click();
  await page.clock.runFor(500);
  await page.locator('#release').click();
  await expect(page.locator('#count')).toHaveText('0/16');
});

test('everything fits on small screens', async ({ page }) => {
  await visit(page, 3);
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [1024, 600]] as const) {
    await page.setViewportSize({ width, height });
    for (const id of ['choir', 'depth', 'notes', 'down', 'up']) {
      const box = (await page.locator(`#${id}`).boundingBox())!;
      expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, `${id}, ${width}x${height}`).toBe(true);
    }
  }
});

test('there’s a way back to the home page', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toBeInViewport();
});
