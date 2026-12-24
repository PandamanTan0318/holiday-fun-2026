import { expect, test, type Page } from '@playwright/test';
import { eveningOf } from '../src/evenings';
import { Market } from '../src/market';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  // Nobody moves, so that everybody is where the evening's number says.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});

test.afterEach(() => expect(problems).toEqual([]));

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const tickets = (page: Page) => page.locator('#wanted li:not(.found)');
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('seen-gerald:book') ?? 'null') as { at: number; nights: Record<string, { found: string[]; sightings: number }> });

/** Go somewhere with the hint, and work out where that has put them on the screen. */
async function showAndTap(page: Page, ticket: string, at: { x: number; y: number }): Promise<void> {
  const card = page.locator('#wanted li', { has: page.getByRole('heading', { name: ticket }) });
  if (await card.getByRole('button', { name: /Any idea/ }).count()) await card.getByRole('button').click();
  await card.getByRole('button', { name: /Show me/ }).click();
  // The hint is a little to one side. See lookNear in main.ts.
  const seen = await page.evaluate(() => {
    const desk = document.querySelector('#wanted')!;
    const box = desk.getBoundingClientRect();
    const aside = getComputedStyle(desk).flexDirection === 'column';
    return { right: aside ? document.querySelector('#desk')!.getBoundingClientRect().left - 4 : innerWidth, bottom: aside ? innerHeight : box.top - 6 };
  });
  const zoom = 1.1;
  const half = { x: seen.right / 2 / zoom, y: seen.bottom / 2 / zoom };
  const middle = {
    x: Math.min(3000 - half.x, Math.max(half.x, at.x + ((at.x * 7) % 90) - 45)),
    y: Math.min(1950 - half.y, Math.max(half.y - 70, at.y - 28 + ((at.y * 5) % 50) - 25)),
  };
  await page.mouse.click(seen.right / 2 + (at.x - middle.x) * zoom, seen.bottom / 2 + (at.y - 24 - middle.y) * zoom);
}

test('finds everyone, then Gerald, and opens the next evening', async ({ page }) => {
  test.setTimeout(180_000);
  const market = new Market(eveningOf(1), 1);
  await expect(tickets(page)).toHaveCount(3);
  const { lost } = market.evening;
  // Three can be found at once, and then the next three are asked after.
  for (const batch of [lost.slice(0, 3), lost.slice(3, 6), lost.slice(6)]) {
    for (const { id, name, found } of batch) {
      await showAndTap(page, name, market.whereIs(id)!);
      await expect(page.locator('#bubble')).toHaveText(found);
      expect((await saved(page)).nights[1]!.found).toContain(id);
    }
    await expect(page.locator('#wanted .found')).toHaveCount(0, { timeout: 8000 });
  }
  for (const den of market.dens) await showAndTap(page, 'Gerald', den);
  await expect(page.getByRole('heading', { name: 'Everybody’s home' })).toBeVisible({ timeout: 12_000 });
  await page.locator('#next').click();
  await expect(page.locator('#open-evenings')).toContainText('Second Sunday, 0 of 8 found');
  expect((await saved(page)).at).toBe(2);
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'Has Anybody Seen Gerald?' })).toContainText('9 lost souls found');
});

test('picks up where it was left', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('seen-gerald:book', '{"at":1,"nights":{"1":{"found":["klaus","otto"],"sightings":0,"pickles":[1]}}}'));
  await page.reload();
  await expect(page.locator('#open-evenings')).toContainText('First Sunday, 2 of 8 found');
  await expect(page.locator('#pickles')).toContainText('1 of 5');
  await expect(page.getByRole('heading', { name: 'Klaus' })).toHaveCount(0);
  await page.locator('#open-evenings').click();
  await expect(button(page, /Second Sunday/)).toBeDisabled();
  await button(page, 'Back to the market').click();
  await expect(page.locator('#evenings')).toBeHidden();
});

test('asks people from the keyboard, and describes them', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  // The market's greeting would talk over a description that is still to come.
  await expect(page.locator('#news')).toHaveText(/^Lost somebody/);
  await page.locator('#market').focus();
  await page.keyboard.press('ArrowRight', { delay: 60 });
  await expect(page.locator('#news')).toHaveText(/Grown-up|Child|Nobody/);
  await page.keyboard.press('m');
  await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Control+m');
  await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'false');
});

test('moves, when it may', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const picture = () => page.locator('#market').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/jpeg', 0.3));
  const before = await picture();
  await expect.poll(async () => (await picture()) !== before).toBe(true);
});

test('keeps every control in reach on small screens', async ({ page }) => {
  for (const finished of [false, true]) {
    if (finished) {
      const found = eveningOf(1).lost.map(({ id }) => id);
      await page.evaluate((ids) => localStorage.setItem('seen-gerald:book', JSON.stringify({ at: 1, nights: { 1: { found: ids, sightings: 3, pickles: [] } } })), found);
      await page.reload();
    }
    for (const [width, height] of [[320, 568], [568, 320], [844, 390], [820, 1180], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const covered = await page.evaluate(() =>
        [...document.querySelectorAll('#corner > *, #open-evenings, #onward:not([hidden]), #wanted:not([hidden]) li:first-child button')].filter((control) => {
          const box = control.getBoundingClientRect();
          const inset = 4;
          return ([[box.left + inset, box.top + inset], [box.right - inset, box.bottom - inset]] as const).some(([x, y]) => {
            const top = document.elementFromPoint(x, y);
            return !top || !control.contains(top);
          });
        }).map(({ id, textContent }) => id || textContent),
      );
      expect(covered, `at ${width} by ${height}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  }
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
  await expect(tickets(page)).toHaveCount(3);
});
