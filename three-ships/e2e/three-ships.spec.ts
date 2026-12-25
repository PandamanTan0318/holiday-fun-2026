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

const SAVED_AS = 'three-ships:log';
const HOURS = ['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
async function open(page: Page, done = 0): Promise<void> {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
  }, [SAVED_AS, JSON.stringify({ done: Object.fromEntries(HOURS.slice(0, done).map((id) => [id, { clean: true, nears: 1 }])), best: 0 })]);
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
  // A press straight after something changes is ignored.
  await page.waitForTimeout(350);
}

test('four o’clock, sent in from the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  test.setTimeout(150000);
  await open(page);
  await expect(page.getByRole('button', { name: 'Five o’clock' })).toBeDisabled();
  await page.getByRole('button', { name: 'Go on watch' }).click();
  await expect(page.locator('#in')).toHaveText('0 of 8 in');
  await expect(page.locator('#chart')).toBeFocused();
  await page.keyboard.press('f');
  // Whoever’s out there, over and over, until it’s finished one way or the other.
  await expect(async () => {
    await page.keyboard.press('.');
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-stage', 'end', { timeout: 250 });
  }).toPass({ timeout: 120000, intervals: [50] });
  await expect(page.locator('#aloud')).not.toBeEmpty();
  if (await page.getByRole('heading', { name: 'Everybody’s in' }).isVisible()) {
    await page.waitForTimeout(350);
    await page.getByRole('button', { name: 'Five o’clock' }).last().click();
    await expect(page.getByRole('heading', { name: 'Five o’clock' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Four o’clock, done' })).toBeVisible();
  } else await expect(page.getByRole('heading', { name: 'Three bumps' })).toBeVisible();
});

test('a line drawn by hand, while the tide’s held', async ({ page }) => {
  await page.addInitScript(() => {
    const [random, next] = [Math.random, [] as number[]];
    Object.assign(window, { next });
    Math.random = () => next.shift() ?? random();
  });
  await open(page);
  await page.getByRole('button', { name: 'Go on watch' }).click();
  // Berries, from the east, straight in off the edge.
  await page.evaluate(() => (window as unknown as { next: number[] }).next.push(0.9, 0.61, 0.3, 0.5));
  await page.waitForTimeout(5500);
  await page.getByRole('button', { name: 'Hold the tide' }).click();
  await expect(page.locator('#held')).toBeVisible();
  const { x, y, width } = (await page.locator('#chart').boundingBox())!;
  const at = (px: number, py: number) => [x + (px / 800) * width, y + (py / 800) * width] as const;
  await page.mouse.move(...at(755, 474));
  await page.mouse.down();
  for (const [px, py] of [[720, 452], [600, 452], [520, 470], [494, 508]] as const) await page.mouse.move(...at(px, py), { steps: 6 });
  await page.mouse.up();
  await page.locator('#chart').focus();
  await page.keyboard.press('.');
  await expect(page.locator('#aloud')).toContainText('berries, on its way');
  await page.getByRole('button', { name: 'Hold the tide' }).click();
  await expect(page.locator('#held')).toBeHidden();
  await expect(page.locator('#in')).toHaveText('1 of 8 in', { timeout: 20000 });
  await page.getByRole('button', { name: 'Go off watch' }).click();
  await expect(page.getByRole('heading', { name: 'Four o’clock' })).toBeVisible();
});

test('fits every screen', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes are set here');
  await open(page, 7);
  const check = async (parts: readonly string[], what: string) => {
    for (const [width, height] of [[320, 568], [390, 664], [390, 844], [568, 320], [844, 390], [768, 1024], [1093, 500], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      const out = await page.evaluate((all) => all.filter((part) => {
        const box = document.querySelector(part)!.getBoundingClientRect();
        return !box.width || box.top < 0 || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight + 0.5;
      }), parts);
      expect(out, `${what} at ${width}x${height}`).toEqual([]);
      const chart = (await page.locator('#chart').boundingBox())!;
      expect(chart.width, `${what} at ${width}x${height}`).toBeGreaterThan(260);
      expect(Math.abs(chart.width - chart.height)).toBeLessThan(1);
    }
  };
  await check(['#chart', '#panel', '#acts', '#letter', 'header a'], 'title');
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Go on watch' }).click();
  await check(['#chart', '#panel', '#hold', '#leave', '#log', 'header a'], 'play');
});
