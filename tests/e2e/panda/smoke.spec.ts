import { readFileSync } from 'node:fs';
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

test.afterEach(() => {
  expect(problems).toEqual([]);
});

/**
 * Press about once a second until points are banked. Repeating the press also
 * gets past a title or game-over screen, which use the same one button.
 */
async function pressUntilScore(page: Page, press: () => Promise<void>): Promise<void> {
  const score = page.locator('.hud-score');
  await expect(async () => {
    await press();
    expect(Number(await score.textContent())).toBeGreaterThan(0);
  }).toPass({ intervals: [1000], timeout: 15_000 });
}

/** A fingerprint of the canvas: how many colours it shows, and its pixels. */
function readCanvas(page: Page): Promise<{ colours: number; image: string }> {
  return page.locator('#stage').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D context');
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const colours = new Set<number>();
    for (let i = 0; i < data.length; i += 4 * 97) {
      colours.add(((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0));
    }
    return { colours: colours.size, image: canvas.toDataURL() };
  });
}

test('boots and animates the mountain', async ({ page }) => {
  await expect(page).toHaveTitle('Snowball Panda');
  await expect.poll(async () => (await readCanvas(page)).colours).toBeGreaterThan(5);
  // The title screen may stand still, so start a run before looking for movement.
  await page.keyboard.press('Space');
  const first = await readCanvas(page);
  // Compared here, not by the matcher, which would print both images on failure.
  await expect.poll(async () => (await readCanvas(page)).image !== first.image).toBe(true);
});

test('fills the screen without scrolling', async ({ page }) => {
  const box = await page.locator('#stage').boundingBox();
  expect(box).toMatchObject({ x: 0, y: 0, ...page.viewportSize() });
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return [root.scrollWidth - root.clientWidth, root.scrollHeight - root.clientHeight];
  });
  expect(overflow).toEqual([0, 0]);
});

test('banks points with the Space key', async ({ page }) => {
  await pressUntilScore(page, () => page.keyboard.press('Space'));
});

test('banks points with a click or a tap', async ({ page, hasTouch }) => {
  const stage = page.locator('#game');
  await pressUntilScore(page, () => (hasTouch ? stage.tap() : stage.click()));
});

test('uses relative asset paths, so it can be hosted in a subfolder', () => {
  const html = readFileSync('dist/panda/index.html', 'utf8');
  const paths = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
  expect(paths.length).toBeGreaterThan(1);
  expect(paths.filter((path) => path?.startsWith('/'))).toEqual([]);
});

test('saves the best score when a run ends', async ({ page }) => {
  await pressUntilScore(page, () => page.keyboard.press('Space'));
  // Without another press, the panda soon rolls into a hazard.
  const best = () => page.evaluate(() => Number(localStorage.getItem('snowball-panda:best')));
  await expect.poll(best, { timeout: 25_000 }).toBeGreaterThan(0);
});

test('plays when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  await pressUntilScore(page, () => page.keyboard.press('Space'));
});

test('goes quiet when its tab is hidden in the middle of a run', async ({ page }) => {
  await page.addInitScript(() => {
    const volumes: number[] = [];
    Object.assign(window, { volumes });
    AudioParam.prototype.setTargetAtTime = function (value, _at, pace) {
      // The rolling is the only sound that is steered at this pace.
      if (pace === 0.05) volumes.push(value);
      return this;
    };
  });
  await page.reload();
  const last = () => page.evaluate(() => (window as unknown as { volumes: number[] }).volumes.at(-1) ?? 0);
  await page.keyboard.press('Space');
  await expect.poll(last).toBeGreaterThan(0);
  await page.evaluate(() => {
    // Hidden pages get no more frames.
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(document, 'hidden', { value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await last()).toBe(0);
});

test('dresses the panda without starting a run', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('snowball-panda:goals', 'rocksCrushed-1,bambooCaught-1,biggestBurst-150'));
  await page.reload();
  const outfits = page.getByRole('group', { name: 'Outfits' });
  const hat = outfits.getByRole('button', { name: 'Bobble hat' });
  await expect(outfits.getByRole('button', { name: 'Red scarf' })).toHaveAttribute('aria-pressed', 'true');
  await hat.click();
  await expect(hat).toHaveAttribute('aria-pressed', 'true');
  await outfits.getByRole('button', { name: 'Gold crown, for a Golden Panda' }).click({ force: true });
  await expect(outfits).toContainText('Be a Golden Panda (45 goals)');
  await expect(hat).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.hud-score')).toBeHidden();
  await page.reload();
  await expect(hat).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(page.locator('.hud-score')).toBeVisible();
});
