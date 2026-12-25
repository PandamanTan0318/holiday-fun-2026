import { expect, test, type Page } from '@playwright/test';
import { NIBS } from '../src/nibs';
import { EVIDENCE } from '../src/statements';
import { readFiles, SAVED_AS, writeFiles, type Case } from '../src/store';

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});
test.afterEach(() => expect(problems).toEqual([]));

/** A press straight after something changes is ignored. */
const SETTLE = 340;
async function open(page: Page, saved?: { open: Case | null; closed: Case[] }): Promise<void> {
  if (saved) await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
  }, [SAVED_AS, writeFiles(saved)]);
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
  await page.waitForTimeout(SETTLE);
}
async function go(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(SETTLE);
  await page.getByRole('button', { name, exact: true }).click();
}
const files = async (page: Page) => readFiles(await page.evaluate((key) => localStorage.getItem(key), SAVED_AS));
async function scribble(page: Page): Promise<void> {
  const { x, y, width } = (await page.locator('#sheet').boundingBox())!;
  await page.mouse.move(x + width * 0.3, y + width * 0.3);
  await page.mouse.down();
  for (const [across, down] of [[0.7, 0.35], [0.3, 0.5], [0.7, 0.6]] as const) await page.mouse.move(x + width * across, y + width * down, { steps: 5 });
  await page.mouse.up();
}
const drawings = Object.fromEntries(EVIDENCE.map((kind) => [kind, NIBS[kind]]));

test('a face drawn by hand goes up on the walls', async ({ page }) => {
  await open(page);
  await go(page, 'Take the case');
  await expect(page.getByRole('heading', { name: 'Mrs Edna Pell' })).toBeFocused();
  await expect(page.locator('#lines p')).toHaveCount(1);
  await go(page, 'Go on');
  await expect(page.locator('#lines p')).toHaveCount(2);
  await expect(page.locator('#done')).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('radio', { name: 'Green' }).click();
  await scribble(page);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#done')).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: 'Redo' }).click();
  // Called away, and back again to the same drawing.
  await go(page, 'Back to the station door');
  await page.reload();
  await go(page, 'Carry on with case 1');
  await go(page, 'That’s him');
  await expect(page.locator('#said')).toContainText('By eleven o’clock');
  expect((await files(page)).open!.drawings.face![0]!.colour).toBe(4);
  for (const name of ['Go on', 'Go on', 'Next witness']) await go(page, name);
  await expect(page.getByRole('heading', { name: 'Biscuit, a dog' })).toBeVisible();
});

test('a crayon on the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  await open(page);
  await go(page, 'Take the case');
  await page.locator('#sheet').focus();
  await page.keyboard.press('Space');
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Space');
  await expect(page.locator('#done')).toHaveAttribute('aria-disabled', 'false');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#done')).toHaveAttribute('aria-disabled', 'true');
});

test('from the identity parade to the front page', async ({ page }) => {
  await open(page, { open: { number: 2, telling: 1, drawings, free: false }, closed: [{ number: 1, telling: 0, drawings: NIBS, free: true }] });
  await go(page, 'Carry on with case 2');
  await go(page, 'Go on');
  await go(page, 'Have a look');
  await page.waitForTimeout(SETTLE);
  await page.getByRole('button', { name: /melting/ }).click();
  await expect(page.locator('#said')).toContainText('That’s Kevin');
  await page.getByRole('button', { name: /also in crayon/ }).click();
  await expect(page.locator('#said')).toContainText('another year');
  await page.getByRole('button', { name: /just like your drawing/ }).click();
  await go(page, 'Ask him some questions');
  for (const name of ['Where were you tonight?', 'What are those animals?', 'Why give yourself up?']) {
    await go(page, name);
    await go(page, 'I see');
  }
  await go(page, 'Why does nobody agree what you look like?');
  for (let i = 0; i < 4; i++) await go(page, 'Go on');
  await go(page, 'Let him go');
  // From here it’s only the last page, even after a reload.
  expect((await files(page)).open!.free).toBe(true);
  await page.reload();
  await go(page, 'Carry on with case 2');
  await expect(page.locator('#form')).toContainText('The last page');
  await go(page, 'Show me what Nibs wanted');
  await expect(page.locator('#done')).toHaveAttribute('aria-disabled', 'false', { timeout: 10000 });
  await go(page, 'That’s what I wanted');
  await go(page, 'Go on');
  await go(page, 'Read the paper');
  const paper = page.getByRole('img', { name: /The Dithering Gazette/ });
  await expect.poll(() => paper.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBe(1000);
  await page.waitForTimeout(SETTLE);
  const saving = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save the page' }).click();
  expect((await saving).suggestedFilename()).toBe('dithering-gazette-2.png');
  await go(page, 'Back to the station');
  await expect(page.locator('#cases li')).toHaveCount(2);
  expect(await files(page)).toMatchObject({ open: null, closed: [{ number: 1 }, { number: 2 }] });
});

test('every scene plays, and every one of them keeps still when asked', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await go(page, 'Take the case');
  for (const kind of EVIDENCE) {
    await expect(page.locator('#done')).toHaveAttribute('aria-disabled', 'true');
    await go(page, 'Let Constable Nibs do it');
    await page.waitForTimeout(SETTLE);
    await page.locator('#done').click();
    if (kind === 'coat') await page.emulateMedia({ reducedMotion: 'no-preference' });
    await go(page, 'Go on');
    await go(page, 'Go on');
    await page.waitForTimeout(SETTLE);
    await page.locator('#next button').click();
    if (kind === 'coat') await page.emulateMedia({ reducedMotion: 'reduce' });
  }
  await expect(page.locator('#said')).toContainText('gave himself up');
});

test('fits every screen', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes are set here');
  await open(page);
  await go(page, 'Take the case');
  for (const [width, height] of [[1280, 720], [844, 390], [667, 375], [568, 320], [390, 844], [360, 640], [768, 1024]] as const) {
    await page.setViewportSize({ width, height });
    for (const id of ['#more', '#paper', '#done', '#nibs', '#station', '#widths']) {
      const box = (await page.locator(id).boundingBox())!;
      expect(box.x, `${id} at ${width}`).toBeGreaterThanOrEqual(0);
      expect(box.y, `${id} at ${width}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${id} at ${width}`).toBeLessThanOrEqual(width);
      expect(box.y + box.height, `${id} at ${width}`).toBeLessThanOrEqual(height);
    }
    expect((await page.locator('#paper').boundingBox())!.width, `the sheet at ${width}`).toBeGreaterThan(200);
  }
});

test('a tab that’s been forgotten doesn’t undo one that hasn’t', async ({ page, context }) => {
  await open(page);
  await go(page, 'Take the case');
  const other = await context.newPage();
  await other.goto('./');
  await other.evaluate(([key, value]) => localStorage.setItem(key!, value!), [SAVED_AS, writeFiles({ open: { number: 1, telling: 0, drawings: { face: NIBS.face, hand: NIBS.hand }, free: false }, closed: [] })]);
  await scribble(page);
  await go(page, 'Back to the station door');
  expect(Object.keys((await files(page)).open!.drawings)).toEqual(['face', 'hand']);
  await expect(page.getByRole('button', { name: 'Carry on with case 1' })).toBeVisible();
});
