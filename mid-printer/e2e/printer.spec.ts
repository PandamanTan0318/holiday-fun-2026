import { expect, test, type Page } from '@playwright/test';
import { KEPT_AS, NEW, type Kept } from '../src/store';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();
const kept = (page: Page): Promise<Kept> => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}') as Kept, KEPT_AS);
async function carryOn(page: Page, some: Partial<Kept>): Promise<void> {
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEPT_AS, JSON.stringify({ ...NEW, ...some })]);
  await page.reload();
  await press(page, /^Carry on/);
}
const lcd = (page: Page) => page.locator('#lcd');

test('prints the first sheet once it’s got some paper', async ({ page }) => {
  await press(page, 'Start');
  await press(page, 'Go');
  await expect(lcd(page)).toHaveText('TRAY EMPTY');
  await press(page, /^The paper tray/);
  await press(page, /^A4/);
  await press(page, 'Shut the tray');
  await expect(lcd(page)).toHaveText('READY AGAIN');
  await press(page, 'Go');
  await expect(page.getByRole('heading', { name: 'The order of service' })).toBeVisible();
  await press(page, 'Next');
  await expect(page.locator('#note')).toContainText('my uncle');
  expect((await kept(page)).job).toBe(1);
});

test('can be mended with a keyboard, and doesn’t lose its place', async ({ page }) => {
  await carryOn(page, { job: 1 });
  await page.locator('[data-do="power"]').focus();
  await page.keyboard.press('Enter');
  await expect(lcd(page)).toHaveText('');
  await expect(page.locator('[data-do="power"]')).toBeFocused();
  await page.locator('[data-do="door:c"]').focus();
  await page.keyboard.press('Space');
  await page.locator('[data-do="tinsel"]').focus();
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('Enter');
  await expect(page.locator('#said')).toContainText('That’s all of it.');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-do="door:c"]')).toBeFocused();
});

test('prints snow, and thinks that’s fine', async ({ page }) => {
  await carryOn(page, { job: 4 });
  await press(page, 'Go');
  await expect(page.getByRole('heading', { name: 'Snow' })).toBeVisible();
  await press(page, 'Have another look');
  await press(page, 'Menu');
  await expect(lcd(page)).toContainText('DARKNESS 0');
  await press(page, 'OK');
  await press(page, 'Up');
  await press(page, 'OK');
  await press(page, 'Go');
  await expect(page.locator('.verse')).toContainText('snow on snow');
});

test('has a manual and a helpline', async ({ page }) => {
  await carryOn(page, { job: 2 });
  const read = page.getByRole('button', { name: 'Read the manual' });
  const narrow = await read.isVisible();
  if (narrow) await read.click();
  for (let i = 0; i < 3; i += 1) await press(page, 'Next page');
  await expect(page.getByRole('heading', { name: 'The drum' })).toBeVisible();
  if (narrow) await press(page, 'Put it down');
  await press(page, 'Ring the helpline');
  await expect(page.locator('#said')).toContainText('down, down, up');
});

test('wants a letter', async ({ page }) => {
  await carryOn(page, { job: 7 });
  await press(page, 'Go');
  await expect(lcd(page)).toHaveText('LOAD LETTER');
  await press(page, 'Pen and paper');
  const words = page.getByRole('textbox', { name: 'Your letter' });
  await press(page, 'Fold it up');
  await expect(page.locator('#sheet')).toContainText('You haven’t said anything yet');
  await words.fill('Dear Printer, <b>hello</b>.');
  await press(page, 'Fold it up');
  await press(page, /^The paper tray/);
  await press(page, /^Your letter/);
  await press(page, 'Shut the tray');
  await press(page, 'Go');
  await expect(page.locator('#sheet')).toContainText('Thank you for your letter');
  expect((await kept(page)).letter).toBe('Dear Printer, <b>hello</b>.');
  await press(page, 'Look behind door C');
  await expect(page.locator('#said')).toContainText('robin');
  await press(page, 'Put the tinsel back');
  await press(page, 'Shut the door, quietly');
  await expect(page.locator('.verse')).toContainText('give my heart');
  expect(await kept(page)).toMatchObject({ job: 8, done: true });
  await press(page, 'Go and sing');
  await press(page, 'Take a call-out');
  await expect(page.locator('#note')).toHaveText('It’s broken.');
});

test('fits, and never hides the pen', async ({ page }) => {
  for (const [width, height] of [[320, 568], [667, 375], [390, 844], [820, 1180], [1280, 720], [1280, 900]] as const) {
    await page.setViewportSize({ width, height });
    await carryOn(page, { job: 7 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const [pen, note] = [(await page.locator('[data-do="pen"]').boundingBox())!, (await page.locator('#note').boundingBox())!];
    expect(note.x).toBeGreaterThanOrEqual(0);
    expect(note.y >= pen.y + pen.height || note.y + note.height <= pen.y + 4).toBe(true);
  }
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page.locator('#mid-printer .note')).toHaveText('7 of 8 sheets printed');
});
