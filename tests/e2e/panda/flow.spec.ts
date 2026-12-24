import { expect, test, type Page } from '@playwright/test';

/**
 * Whole-game flows. The page runs on a fake clock, which also seeds the slope
 * (`main.ts` seeds from `Date.now()`), so every run here is the same and fast.
 */
const START = new Date('2027-01-01T00:00:00Z');
const SECOND = 1000;

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.clock.install({ time: START });
  await page.goto('./');
  await page.clock.pauseAt(new Date(START.getTime() + SECOND));
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

const press = (page: Page) => page.keyboard.press('Space');
const score = (page: Page) => page.locator('.hud-score');
const gameOver = (page: Page) => page.getByRole('heading', { name: 'Wipeout!' });

/**
 * Play at ten frames a second. Each jump draws one frame, so this is far
 * quicker than `runFor`. The game itself still advances in its fixed steps.
 */
async function playFast(page: Page, ms: number): Promise<void> {
  for (let t = 0; t < ms; t += 100) await page.clock.fastForward(100);
}

/** Roll without pressing until the panda crashes and the card shows. */
async function rollUntilCrash(page: Page): Promise<void> {
  for (let i = 0; i < 90 && !(await gameOver(page).isVisible()); i++) {
    await playFast(page, SECOND);
  }
  await expect(gameOver(page)).toBeVisible();
}

test('goes from title to run to game over and back', async ({ page }) => {
  await page.clock.runFor(100);
  await expect(page.getByRole('heading', { name: 'Snowball Panda' })).toBeVisible();
  await expect(score(page)).toBeHidden();

  await press(page);
  await page.clock.runFor(1.5 * SECOND);
  await expect(score(page)).toBeVisible();
  await press(page);
  await page.clock.runFor(100);
  const banked = Number(await score(page).textContent());
  expect(banked).toBeGreaterThan(0);

  await rollUntilCrash(page);
  await expect(page.locator('.card-score')).not.toHaveText('0');
  await expect(page.locator('.card-best')).toHaveText('New best!');

  await press(page);
  await page.clock.runFor(100);
  await expect(gameOver(page)).toBeHidden();
  await expect(score(page)).toHaveText('0');
});

test('shows the saved best score on the next visit', async ({ page }) => {
  await press(page);
  await page.clock.runFor(1.5 * SECOND);
  await press(page);
  await rollUntilCrash(page);
  const best = await page.locator('.card-score').textContent();
  await page.reload();
  await page.clock.runFor(100);
  await expect(page.locator('.screen-best')).toHaveText(`Best ${best}`);
});

test('pauses when the tab is hidden, and resumes without bursting', async ({ page }) => {
  await press(page);
  await page.clock.runFor(1.5 * SECOND);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await playFast(page, 10 * SECOND);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();

  await press(page);
  await page.clock.runFor(100);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeHidden();
  await expect(score(page)).toHaveText('0');
});

test('mutes without pressing the game button, and remembers it', async ({ page }) => {
  await page.clock.runFor(100);
  await page.getByRole('button', { name: 'Turn sound off' }).click();
  await page.clock.runFor(100);
  await expect(page.getByRole('heading', { name: 'Snowball Panda' })).toBeVisible();

  await page.reload();
  const unmute = page.getByRole('button', { name: 'Turn sound on' });
  await expect(unmute).toBeVisible();
  // With the button focused, Space belongs to the button alone.
  await unmute.focus();
  await press(page);
  await page.clock.runFor(100);
  await expect(page.getByRole('button', { name: 'Turn sound off' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Snowball Panda' })).toBeVisible();
});

test('offers the way home between runs only', async ({ page }) => {
  const home = page.getByRole('link', { name: 'Back to the home page' });
  await page.clock.runFor(100);
  await expect(home).toBeVisible();
  // Space still belongs to the game, even with the link focused.
  await home.focus();
  await press(page);
  await page.clock.runFor(SECOND);
  await expect(score(page)).toBeVisible();
  await expect(home).toBeHidden();

  await rollUntilCrash(page);
  // Pressing down on it must not roll again.
  await home.hover();
  await page.mouse.down();
  await page.clock.runFor(100);
  await expect(gameOver(page)).toBeVisible();
  await page.mouse.up();
  await expect(page).toHaveTitle('Holiday fun');
});

test('goes home with the keyboard', async ({ page }) => {
  await page.clock.runFor(100);
  await page.getByRole('link', { name: 'Back to the home page' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveTitle('Holiday fun');
});

test('keeps text on the screen in every phase', async ({ page }) => {
  const outside = () =>
    page.locator('#hud :visible').evaluateAll((elements) =>
      elements
        .filter((element) => element.textContent?.trim())
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight;
        })
        .map((element) => `${element.className}: ${element.textContent}`),
    );
  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(size);
    await page.reload();
    // A wide font, since players' fonts differ and wide ones overflow first.
    await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana !important }' });
    await page.clock.runFor(SECOND);
    expect(await outside(), `title at ${size.width}`).toEqual([]);
    await press(page);
    await page.clock.runFor(1.5 * SECOND);
    expect(await outside(), `playing at ${size.width}`).toEqual([]);
    await press(page);
    await rollUntilCrash(page);
    await page.clock.runFor(SECOND);
    expect(await outside(), `game over at ${size.width}`).toEqual([]);
  }
});

test('survives two minutes of erratic play without an error', async ({ page }) => {
  let runs = 0;
  let wasOver = false;
  for (let i = 0; i < 60; i++) {
    await press(page);
    // An uneven rhythm, two seconds on average.
    await playFast(page, 500 + ((i * 7919) % 3100));
    const over = await gameOver(page).isVisible();
    if (over && !wasOver) runs++;
    wasOver = over;
  }
  expect(runs).toBeGreaterThan(2);
});
