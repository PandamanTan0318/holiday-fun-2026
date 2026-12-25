import { expect, test, type Page } from '@playwright/test';
import { fieldOf, KEPT_AS, NEW, type Here, type Kept } from '../src/store';
import { LAST } from '../src/words';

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
const at = (page: Page, square: number) => page.locator(`[data-at="${square}"]`);
const none: Here = { size: null, seed: 1, open: [], holly: [], bangs: [] };
async function start(page: Page, some: Partial<Kept>): Promise<void> {
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEPT_AS, JSON.stringify({ ...NEW, ...some })]);
  await page.reload();
}
/** Everything but one square, so there’s one thing left to do. */
const nearly = (stop: number, size: Here['size'] = null, seed = 1): { here: Here; last: number } => {
  const field = fieldOf({ stop, here: { ...none, size, seed } });
  const all = field.pies.flatMap((pie, each) => (pie ? [] : [each]));
  // One that wouldn’t have been cleared by somebody next to it who’s counted none.
  const last = [...all].reverse().find((each) => !field.clear.includes(each) && field.pies.some((pie, other) => pie && Math.abs((other % field.wide) - (each % field.wide)) < 2 && Math.abs(Math.floor(other / field.wide) - Math.floor(each / field.wide)) < 2))!;
  return { here: { ...none, size, seed, open: all.filter((each) => each !== last) }, last };
};

test('gets across the first field on what the shepherd says', async ({ page }) => {
  await press(page, 'Set off');
  await press(page, 'Go in');
  for (let i = 0; i < 20 && !(await page.getByRole('dialog').isVisible()); i += 1) {
    await press(page, 'Ask the shepherd');
    const pies = /pies?\.$/.test((await page.locator('#said').textContent())!);
    await press(page, pies ? 'Holly' : 'Clear it');
    for (const square of await page.locator('.marked').evaluateAll((all) => all.map((each) => Number((each as HTMLElement).dataset.at)))) await at(page, square).click();
    await page.waitForTimeout(50);
    if (await page.locator('#left', { hasText: 'All clear' }).isVisible()) await expect(page.getByRole('dialog')).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Not a crumb' })).toBeVisible();
  await press(page, 'Up to the next one');
  expect(await kept(page)).toMatchObject({ stop: 1, here: null, bangs: 0 });
});

test('a pie going off is only a bang, and it’s remembered', async ({ page }) => {
  await start(page, { here: none });
  await press(page, 'Carry on');
  const pie = fieldOf({ stop: 0, here: none }).pies.indexOf(true);
  await at(page, pie).click();
  await expect(at(page, pie)).toHaveAccessibleName(/gone off/);
  await expect(page.locator('#said')).not.toBeEmpty();
  await page.reload();
  await press(page, 'Carry on');
  await expect(at(page, pie)).toHaveAccessibleName(/gone off/);
  expect((await kept(page)).bangs).toBe(1);
});

test('can be done with the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Set off' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Go in' }).focus();
  await page.keyboard.press('Enter');
  const focused = page.locator('#field :focus');
  await expect(focused).toHaveAccessibleName(/^Row 5, square 3: robin/);
  await page.keyboard.press('ArrowLeft');
  await expect(focused).toHaveAccessibleName('Row 5, square 2: snow');
  await page.keyboard.press('f');
  await expect(focused).toHaveAccessibleName('Row 5, square 2: holly');
  await page.keyboard.press('Enter');
  await expect(focused).toHaveAccessibleName('Row 5, square 2: holly');
  await page.keyboard.press('f');
  await expect(focused).toHaveAccessibleName('Row 5, square 2: snow');
  await press(page, 'Holly');
  await focused.or(at(page, 21)).first().focus();
  await page.keyboard.press('Enter');
  await expect(at(page, 21)).toHaveAccessibleName('Row 5, square 2: holly');
});

test('right click does holly, and a wrong bit’s pointed out', async ({ page }) => {
  await start(page, { here: none });
  await press(page, 'Carry on');
  const field = fieldOf({ stop: 0, here: none });
  const open = (await kept(page)).here!.open;
  const wrong = field.pies.findIndex((pie, each) => !pie && !open.includes(each));
  await at(page, wrong).click({ button: 'right' });
  await expect(at(page, wrong)).toHaveAccessibleName(/holly$/);
  await press(page, 'Ask the shepherd');
  await expect(page.locator('#said')).toContainText('where there isn’t a pie');
  await expect(at(page, wrong)).toHaveAccessibleName(/marked by the shepherd$/);
});

test('says who’s counting what', async ({ page }) => {
  await start(page, { here: none });
  await press(page, 'Carry on');
  await at(page, 22).click();
  await expect(page.locator('#said')).toHaveText(/^Robin, \d\. Robins count/);
  await expect(page.locator('.seen')).toHaveCount(5);
});

test('gets to Mrs Pargeter’s, and what the pies say', async ({ page }) => {
  const { here, last } = nearly(LAST);
  await start(page, { stop: LAST, here });
  await press(page, 'Carry on');
  await at(page, last).click();
  await expect(page.getByRole('img', { name: 'The garden from above. The pies spell HI.' })).toBeVisible();
  await press(page, 'Knock on the door');
  await press(page, 'Take one');
  await press(page, 'Go home');
  expect(await kept(page)).toMatchObject({ done: true, here: null });
  await expect(page.getByRole('button', { name: 'A bad field' })).toBeVisible();
});

test('counts other fields once, and leaves the way up alone', async ({ page }) => {
  const { here: out, last } = nearly(0, 'small', 77);
  await start(page, { stop: 3, here: none, done: true, out });
  await press(page, 'Back to the small field');
  await at(page, last).click();
  await expect(page.getByRole('button', { name: 'Another one' })).toBeVisible();
  await page.reload();
  const now = await kept(page);
  expect(now).toMatchObject({ stop: 3, crossed: 1, clean: 1, out: null });
  expect(now.here).not.toBeNull();
  await expect(page.locator('#card')).toContainText('1 other field, without a bang');
});

test('fits, and has a way home', async ({ page }) => {
  await start(page, { done: true, stop: LAST, here: none });
  await press(page, /^Carry on/);
  for (const [width, height] of [[320, 568], [390, 844], [667, 375], [1280, 720], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height });
    const spill = await page.evaluate(() => ({
      across: document.documentElement.scrollWidth - innerWidth,
      // Nothing between the rows, and nothing off the side.
      gap: Math.round(document.querySelector('#field')!.getBoundingClientRect().height - 6 - 9 * document.querySelector('[data-at="0"]')!.getBoundingClientRect().height),
      small: document.querySelector('[data-at="0"]')!.getBoundingClientRect().width < 32,
    }));
    expect(spill, `${width}`).toEqual({ across: 0, gap: 0, small: false });
  }
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '../');
});
