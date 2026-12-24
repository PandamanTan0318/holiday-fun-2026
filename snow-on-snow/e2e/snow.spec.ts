import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});
test.afterEach(() => expect(problems).toEqual([]));

const HELPERS = 12;
/** Opens the page in the middle of a winter. */
async function open(page: Page, winter: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript((saved) => {
    if (localStorage.getItem('snow-on-snow:winter')) return;
    localStorage.setItem('snow-on-snow:winter', JSON.stringify({ taps: 1, ...saved, at: Date.now() }));
  }, winter);
  await page.goto('./');
}
const sky = (page: Page) => page.locator('#sky');
const tab = (page: Page, name: string) => page.getByRole('tab', { name });
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('snow-on-snow:winter')!) as { total: number; owned: number[]; carrots: number; number: number; ended: unknown; answers: object; at: number });

test('goes from a first snowflake to a first pair of scissors', async ({ page, hasTouch }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Snow on Snow on Snow' })).toBeVisible();
  for (let i = 0; i < 12; i++) await (hasTouch ? sky(page).tap({ position: { x: 150, y: 190 } }) : sky(page).click({ position: { x: 150, y: 190 } }));
  await expect(page.locator('#intro')).toHaveClass('gone');
  const scissors = page.locator('#hire .row').first();
  await expect(scissors).toHaveAttribute('aria-disabled', 'false');
  await (hasTouch ? scissors.tap() : scissors.click());
  await expect(scissors).toContainText('Paper scissors × 1');
  await expect(page.locator('#speed')).toHaveText('0.2 a second');
  await page.reload();
  await expect(scissors).toContainText('Paper scissors × 1');
});

test('keeps snowing while the sky or the space bar is held', async ({ page }) => {
  await page.goto('./');
  const count = async () => Number(await page.locator('#flakes').textContent());
  await sky(page).focus();
  await page.keyboard.down('Space');
  await expect.poll(count).toBeGreaterThan(4);
  await page.keyboard.up('Space');
  await page.waitForTimeout(250);
  const now = await count();
  await page.waitForTimeout(500);
  expect(await count()).toBe(now);
  await page.mouse.move(150, 220);
  await page.mouse.down();
  await expect.poll(count).toBeGreaterThan(now + 4);
  await page.mouse.up();
});

test('files a letter once it’s answered', async ({ page }) => {
  await open(page, { total: 7000, flakes: 10, highest: 4, owned: [3] });
  await tab(page, 'Letters').click();
  await expect(page.locator('#tab-letters b')).toHaveText('2');
  await page.getByRole('button', { name: /^Stop\?/ }).dblclick();
  await expect(page.locator('#reply')).toContainText('more slowly');
  await expect(page.locator('#tab-letters b')).toHaveText('1');
  await expect(page.locator('.letter .who')).toHaveText('Dot Pottle, 7');
  await page.getByRole('button', { name: /^Leave it with us/ }).press('Enter');
  await expect(page.locator('#reply')).toBeFocused();
  await page.getByText('Letters you’ve answered').click();
  await expect(page.locator('#filed li')).toHaveCount(2);
});

test('teaches a trick once for a double click', async ({ page }) => {
  await open(page, { total: 1e6, flakes: 1e6, highest: 7, owned: [10, 10] });
  await tab(page, 'Tricks').click();
  const before = await page.locator('#teach .row').count();
  await page.getByRole('button', { name: /^Mittens/ }).dblclick();
  await expect(page.locator('#teach .row')).toHaveCount(before - 1);
  await expect(page.locator('#teach .row').first()).toBeFocused();
});

test('melts, and leaves carrots to spend', async ({ page }) => {
  await open(page, { total: 1e9, flakes: 1e9, highest: 12, owned: [20, 10] });
  await tab(page, 'Carrots').click();
  await page.locator('#thaw').click();
  await expect(page.locator('#ask')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#ask')).toBeHidden();
  await page.locator('#thaw').click();
  await page.locator('#yes').click();
  await expect(page.locator('#basket')).toHaveText('7 carrots, 7 to spend');
  await expect(page.locator('#headline')).toContainText('SPRING! 7 carrots');
  await page.getByRole('button', { name: /^The drawer of scissors/ }).click();
  await expect(page.locator('#basket')).toHaveText('7 carrots, 4 to spend');
  await tab(page, 'Helpers').click();
  await expect(page.locator('#hire .row').first()).toContainText('× 25');
  expect((await saved(page)).number).toBe(2);
});

test('lets the wind blow', async ({ page }) => {
  await open(page, { total: 1e5, flakes: 0, highest: 5, owned: [10], wind: 1 });
  await page.locator('#gust').click();
  await expect(page.locator('#speed')).toContainText('gust ×4');
  await expect(page.locator('#gust')).toHaveText('Whoosh! ×4');
});

test('says what fell in the night', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('snow-on-snow:winter', JSON.stringify({ taps: 1, total: 5000, flakes: 0, highest: 4, owned: [100, 50, 10], at: Date.now() - 3600_000 })));
  await page.goto('./');
  await expect(page.locator('#headline')).toHaveText(/^SNOW HAD FALLEN, SNOW ON SNOW\. .+ while you were out\. It’s over /);
});

test('gets to the end, which can be seen again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { total: 7e17, flakes: 0, highest: 30, owned: Array(HELPERS).fill(1), number: 5, time: 3300, taps: 900 });
  const end = page.locator('#end');
  await expect(end).toBeVisible();
  await expect(page.locator('#end-title')).toBeFocused();
  await expect(page.locator('#sum')).toHaveText('It took you 55 minutes, 5 winters and 900 snowflakes made by hand.');
  await page.getByRole('button', { name: 'Go on snowing' }).click();
  await expect(end).toBeHidden();
  await tab(page, 'Carrots').click();
  await page.getByRole('button', { name: 'See the end again' }).click();
  await expect(end).toBeVisible();
  await page.getByRole('link', { name: 'Put it back on the shelf' }).click();
  await expect(page).toHaveTitle('Holiday fun');
});

test('follows along when another window is being used', async ({ page, context }) => {
  await open(page, { total: 100, flakes: 100, owned: [1] });
  const other = await context.newPage();
  await other.goto('./');
  await other.locator('#hire .row').first().click();
  await expect(other.locator('#hire .row').first()).toContainText('× 2');
  await expect(page.locator('#hire .row').first()).toContainText('× 2');
  // Using the first one again makes the other follow, and nothing is lost on the way.
  await page.locator('#hire .row').first().click();
  await expect(other.locator('#hire .row').first()).toContainText('× 3');
});

test('fits every screen', async ({ page }) => {
  await open(page, { total: 3e9, flakes: 3e9, highest: 13, owned: Array(HELPERS).fill(12), wind: 1 });
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(150);
    const wrong = await page.evaluate(() => {
      const box = (id: string) => document.querySelector(id)!.getBoundingClientRect();
      const [depth, gust] = [box('#depth'), box('#gust')];
      const out = [...document.querySelectorAll('#top > *, #tabs button, #depth, #gust, #amount button')].filter((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return left < 0 || right > innerWidth + 1 || top < 0 || bottom > innerHeight + 1 || element.scrollWidth > element.clientWidth + 1;
      });
      return [out.map((element) => element.id || element.textContent), depth.right > gust.left && depth.bottom > gust.top && depth.top < gust.bottom, document.documentElement.scrollWidth > innerWidth];
    });
    expect(wrong, `at ${size.width}`).toEqual([[], false, false]);
  }
});

test('works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() {
      throw new DOMException('Blocked', 'SecurityError');
    },
  }));
  await page.goto('./');
  await sky(page).click({ position: { x: 150, y: 190 } });
  await expect(page.locator('#flakes')).toHaveText('1');
});
