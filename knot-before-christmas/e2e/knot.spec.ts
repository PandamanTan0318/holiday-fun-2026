import { expect, test, type Page } from '@playwright/test';
import { makeKnot } from '../src/knots';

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

const board = (page: Page) => page.locator('#board');
const caught = (page: Page) => page.locator('#caught');
const card = (page: Page) => page.locator('#card');

/** Drag every clip to its place in the answer. */
async function solve(page: Page, index: number): Promise<void> {
  const { home, start } = makeKnot(index);
  for (let i = 0; i < home.length; i++) {
    if (await card(page).isVisible()) return;
    const { x, y, width } = (await board(page).boundingBox())!;
    const onScreen = (at: { x: number; y: number }) => [x + (at.x * width) / 1000, y + (at.y * width) / 1000] as const;
    await page.mouse.move(...onScreen(start[i]!));
    await page.mouse.down();
    await page.mouse.move(...onScreen(home[i]!), { steps: 3 });
    await page.mouse.up();
  }
}

test('untangles the first box by dragging, and hangs it on the house', async ({ page }) => {
  await expect(page.locator('#box-name')).toHaveText('Box 1 of 12');
  await expect(caught(page)).toContainText('caught');
  await solve(page, 0);
  await expect(card(page)).toBeVisible();
  await expect(card(page).getByRole('heading')).toHaveText('Lit!');
  await page.getByRole('button', { name: 'Open the next box' }).click();
  await expect(page.locator('#box-name')).toHaveText('Box 2 of 12');
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'Knot Before Christmas' })).toContainText('1 of 12 strings up');
});

test('keeps a half-done knot, and can knot it again', async ({ page }) => {
  const picture = () => board(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await board(page).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const tugs = await page.locator('#tugs').textContent();
  expect(tugs).not.toBe('0 tugs');
  await page.reload();
  await expect(page.locator('#tugs')).toHaveText(tugs!);
  const moved = await picture();
  await page.getByRole('button', { name: 'Knot it again' }).click();
  await expect(page.locator('#tugs')).toHaveText('0 tugs');
  await expect.poll(async () => (await picture()) !== moved).toBe(true);
});

test('lets the cat finish a box from the keyboard, without a held key running on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await board(page).focus();
  for (let i = 0; i < 8 && !(await card(page).isVisible()); i++) {
    await page.keyboard.press('h');
    await page.waitForTimeout(80);
  }
  await expect(card(page)).toBeVisible();
  const next = page.getByRole('button', { name: 'Open the next box' });
  await next.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(page.locator('#box-name')).toHaveText('Box 2 of 12');
  await expect(page.locator('#tugs')).toHaveText('0 tugs');
  await expect(board(page)).toBeFocused();
});

test('asks twice before taking the house down', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('knot-before-christmas:house', '{"hung":12,"shed":2}'));
  await page.reload();
  await expect(page.locator('#box-name')).toHaveText('From the shed, no. 3');
  await page.getByRole('button', { name: 'Look at the house' }).click();
  await page.getByRole('button', { name: 'Take it all down and start again' }).click();
  await expect(card(page)).toBeVisible();
  await page.getByRole('button', { name: 'Press again to take it all down' }).click();
  await expect(page.locator('#box-name')).toHaveText('Box 1 of 12');
});

test('fits every screen', async ({ page }) => {
  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 820, height: 1180 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(100);
    const { x, y, width, height } = (await board(page).boundingBox())!;
    expect(width, `board at ${size.width}`).toBeGreaterThanOrEqual(230);
    expect(x + width).toBeLessThanOrEqual(size.width);
    expect(y + height).toBeLessThanOrEqual(size.height);
    const spill = await page.evaluate(() => {
      const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
      return [scrollWidth - clientWidth, scrollHeight - clientHeight];
    });
    expect(spill, `at ${size.width}`).toEqual([0, 0]);

    await page.getByRole('button', { name: 'Look at the house' }).click();
    const button = page.getByRole('button', { name: 'Back to the knot' });
    await expect(button).toBeInViewport({ ratio: 1 });
    await button.click();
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
  await solve(page, 0);
  await expect(card(page)).toBeVisible();
  await page.getByRole('button', { name: 'Open the next box' }).click();
  await expect(page.locator('#box-name')).toHaveText('Box 2 of 12');
});

test('paints the floor on a board 300 pixels wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.reload();
  // The corner is floorboard, not the clear canvas.
  await expect.poll(() => board(page).evaluate((canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(4, 4, 1, 1).data[3])).toBe(255);
});

test('does not take a double-click for a second thought', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('knot-before-christmas:house', '{"hung":12,"shed":2}'));
  await page.reload();
  await page.getByRole('button', { name: 'Look at the house' }).click();
  await page.getByRole('button', { name: 'Take it all down and start again' }).dblclick();
  await expect(card(page)).toBeVisible();
  await expect(page.locator('#box-name')).toHaveText('From the shed, no. 3');
});

test('turns a string gold by going back to its box, and keeps the half-done one', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('knot-before-christmas:house', '{"hung":3,"shed":0}'));
  await page.reload();
  await board(page).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#tugs')).toHaveText('1 tug');
  await page.getByRole('button', { name: 'Look at the house' }).click();
  await expect(card(page).getByRole('button', { name: 'Box 5, the garden fence, not yet' })).toBeDisabled();
  await card(page).getByRole('button', { name: 'Box 1, the porch rail' }).click();
  await expect(page.locator('#box-name')).toHaveText('Box 1 of 12');
  await solve(page, 0);
  await expect(card(page).getByRole('heading')).toHaveText('Gold!');
  await expect(card(page).getByRole('button', { name: 'Box 1, the porch rail, gold' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to where you were' }).click();
  await expect(page.locator('#box-name')).toHaveText('Box 4 of 12');
  await expect(page.locator('#tugs')).toHaveText('1 tug');
});

test('undoes a tug', async ({ page }) => {
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeDisabled();
  await board(page).focus();
  await page.keyboard.press('Space');
  // However many steps it takes, moving one clip is one tug.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tugs')).toHaveText('1 tug');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await undo.click();
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(undo).toBeDisabled();
  await expect(page.locator('#tugs')).toHaveText('2 tugs');
});

test('leaves an old box without finishing it', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('knot-before-christmas:house', '{"hung":12,"shed":2}'));
  await page.reload();
  const look = page.getByRole('button', { name: 'Look at the house' });
  const back = card(page).getByRole('button', { name: 'Back to where you were' });
  await look.click();
  await expect(back).toBeHidden();
  await card(page).getByRole('button', { name: /^Box 3,/ }).click();
  await look.click();
  await back.click();
  await expect(page.locator('#box-name')).toHaveText('From the shed, no. 3');
});
