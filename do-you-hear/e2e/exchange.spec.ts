import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const begin = (page: Page) => button(page, 'Put your headset on').click();
async function listen(page: Page): Promise<void> {
  const last = button(page, 'Pull the cords out');
  while (!(await last.isVisible())) await button(page, 'Go on').click();
  // A press straight after the last line arrives is taken for part of the one before.
  await expect(async () => {
    await last.click({ timeout: 500 });
    await expect(last).toBeHidden({ timeout: 200 });
  }).toPass();
}
/** An evening with all of these put right, and 30 calls gone. */
const late = (page: Page, done: string[]) =>
  page.evaluate((put) => localStorage.setItem('do-you-hear:night', JSON.stringify({ calls: 33, done: put })), done);

test('puts a caller through and writes down what was said', async ({ page }) => {
  await begin(page);
  await button(page, 'Post Office, ringing').click();
  await expect(page.locator('#words')).toContainText('Asked for The Vicarage');
  await button(page, 'The Vicarage').click();
  await expect(page.locator('#words')).toContainText('The Vicarage.');
  await listen(page);
  await expect(page.locator('#time')).toContainText('6.10');
  await button(page, 'Notebook').click();
  await expect(page.getByRole('dialog')).toContainText('nobody to sing the carols');
  await button(page, /stuck/).click();
  await expect(page.locator('#hint')).toContainText('somebody stout');
  await button(page, 'Back to the board').click();
  await page.reload();
  await button(page, 'Carry on').click();
  await expect(page.locator('#time')).toContainText('6.10');
});

test('a wrong number can be the right one', async ({ page }) => {
  await begin(page);
  await button(page, 'Post Office, ringing').click();
  await button(page, 'The Vicarage').click();
  await listen(page);
  await button(page, '12 Church Lane, ringing').click();
  await expect(page.locator('#words')).toContainText('North Pole');
  await button(page, '9 Church Lane').click();
  await listen(page);
  await expect(page.locator('#time')).toContainText('2 of 13');
});

test('a double click answers a lamp and nothing else', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'a mouse');
  await begin(page);
  await button(page, 'Post Office, ringing').dblclick();
  await expect(page.locator('#words')).toContainText('Asked for');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Post Office, ringing')).toBeFocused();
});

test('can be played from the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'keys');
  await button(page, 'Put your headset on').press('Enter');
  await expect(button(page, 'Post Office, ringing')).toBeFocused();
  await page.keyboard.press('Enter');
  await button(page, 'The Vicarage').press('Enter');
  await expect(button(page, 'Go on')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#words')).toContainText('It’s only Winifred');
});

test('everybody who is happy sings at midnight', async ({ page }) => {
  await late(page, ['pig', 'plough', 'santa', 'carols']);
  await page.clock.install();
  await page.reload();
  await button(page, 'Carry on').click();
  await expect(page.locator('#words')).toContainText('put us all through');
  await page.clock.runFor(800);
  await button(page, 'The Vicarage, ringing').click();
  await button(page, 'Garage, ringing').click();
  await expect(page.locator('.cell')).toHaveCount(2);
  await page.clock.runFor(800);
  await button(page, 'Put the rest through').click();
  await expect(page.locator('.cell')).toHaveCount(5);
  await page.clock.runFor(3000);
  await expect(page.locator('#words')).toContainText('Silent night');
  await page.clock.runFor(60_000);
  await expect(page.locator('#words')).toContainText('5 of 13 at midnight');
  expect(await page.evaluate(() => localStorage.getItem('do-you-hear:best'))).toBe('5');
  await page.clock.runFor(800);
  await button(page, 'Have the evening again').click();
  await expect(page.locator('#time')).toContainText('6.00');
});

test('asks before it throws an evening away', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('do-you-hear:night', '{"calls":12,"done":["pig"]}'));
  await page.reload();
  await button(page, 'Start the evening again').click();
  await expect(button(page, 'Lose this evening?')).toBeVisible();
  await page.waitForTimeout(600);
  await button(page, 'Lose this evening?').click();
  await expect(page.locator('#time')).toContainText('6.00');
});

for (const [width, height] of [[320, 568], [390, 664], [568, 320], [1280, 570]] as const)
  test(`everything fits at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(button(page, 'Put your headset on')).toBeInViewport({ ratio: 1 });
    expect((await page.locator('#film').boundingBox())!.height).toBeGreaterThan(90);
    await begin(page);
    await button(page, 'Post Office, ringing').click();
    await expect(page.locator('#words')).toBeInViewport({ ratio: 1 });
    await button(page, 'The Vicarage').click();
    await button(page, 'Go on').click();
    await button(page, 'Go on').click();
    await expect(button(page, 'Go on')).toBeInViewport({ ratio: 1 });
    expect((await page.locator('#film').boundingBox())!.height).toBeGreaterThan(70);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (height > 600 || width > height) expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
  });
