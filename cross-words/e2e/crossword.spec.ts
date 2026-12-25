import { expect, test, type Page } from '@playwright/test';
import { KEPT_AS, NEW, type Kept } from '../src/store';
import { another, LAST, PUZZLES, story, type Sheet } from '../src/words';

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
const here = (page: Page) => page.locator('#grid :focus');
async function start(page: Page, some: Partial<Kept>): Promise<void> {
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEPT_AS, JSON.stringify({ ...NEW, ...some })]);
  await page.reload();
}
/** All of it but the very last letter. */
const nearly = ({ grid }: Sheet): { letters: string; last: string } => {
  const all = grid.letters.map((letter) => letter ?? '.');
  const at = all.findIndex((letter) => letter !== '.');
  const last = all[at]!;
  all[at] = '.';
  return { letters: all.join(''), last };
};

test('does every one by typing whole answers, wherever it goes next', async ({ page }) => {
  for (const [stop, { says, on }] of PUZZLES.entries()) {
    if (stop) await press(page, PUZZLES[stop - 1]!.on);
    else await press(page, 'Sit down');
    await press(page, 'Have a look');
    const { grid } = story(stop);
    for (let i = 0; i < grid.entries.length && !(await page.getByRole('heading', { name: 'It says' }).isVisible()); i += 1) {
      const [, number, way] = /(\d+) (across|down)/.exec((await page.locator('#who').textContent())!)!;
      await page.keyboard.type(grid.entries.find((each) => each.number === Number(number) && each.down === (way === 'down'))!.word);
      if (await page.locator('#grid.done').count()) break;
    }
    await expect(page.getByRole('dialog')).toContainText(`The squares with rings round them say ${says}.`);
    expect(await kept(page)).toMatchObject({ stop, asked: 0 });
    await expect(page.getByRole('button', { name: on })).toBeVisible();
  }
});

test('keeps the letters where they are on a phone that’s on its side', async ({ page }) => {
  for (const [width, height] of [[568, 320], [667, 375], [844, 390]] as const) {
    await page.setViewportSize({ width, height });
    await start(page, { stop: 1 });
    await press(page, 'Carry on');
    await press(page, 'Have a look');
    const places = new Set<number>();
    for (const button of await page.locator('#clues button').all()) {
      await button.evaluate((each: HTMLElement) => each.click());
      const box = (await page.locator('#keys').boundingBox())!;
      expect(box.y + box.height, `${width}`).toBeLessThanOrEqual(height);
      places.add(Math.round(box.y / 60));
    }
    expect(places.size).toBeLessThan(3);
  }
});

test('moves about with the keyboard', async ({ page }) => {
  await start(page, { stop: 1 });
  await press(page, 'Carry on');
  await press(page, 'Have a look');
  await expect(here(page)).toHaveAccessibleName(/^Empty\. 1 across, letter 1 of 7/);
  await page.keyboard.type('par');
  await expect(here(page)).toHaveAccessibleName(/1 across, letter 4 of 7/);
  await page.keyboard.press('Backspace');
  await expect(here(page)).toHaveAccessibleName(/^Empty\. 1 across, letter 3 of 7/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(page.locator('#who')).toContainText('down');
  await page.keyboard.press('Enter');
  await expect(page.locator('#who')).not.toContainText('2 down');
  await page.reload();
  await press(page, 'Carry on');
  await expect(page.locator('#grid')).toContainText('PA');
});

test('crosses out what’s wrong, and Josh puts it right', async ({ page }) => {
  const { letters, last } = nearly(story(0));
  await start(page, { letters });
  await press(page, 'Carry on');
  await page.keyboard.press(last === 'Q' ? 'Z' : 'Q');
  await expect(page.locator('#said')).toContainText('something isn’t right');
  await press(page, 'Check it');
  await expect(page.locator('#grid .wrong')).toHaveCount(1);
  await page.locator('#grid .wrong').click();
  await press(page, 'Ask Josh');
  await expect(page.getByRole('heading', { name: 'It says' })).toBeVisible();
  expect((await kept(page)).asked).toBe(1);
});

test('typing a word always fills that word', async ({ page }) => {
  const { grid } = story(0);
  const vegan = grid.entries.find(({ word }) => word === 'VEGAN')!;
  const prawn = grid.entries.find(({ word }) => word === 'PRAWN')!;
  const read = async (cells: readonly number[]): Promise<string> => ((await kept(page)).letters || '').split('').filter((_, at) => cells.includes(at)).join('');
  // The last letter’s there already.
  const letters = grid.letters.map((letter, at) => (letter && at === vegan.cells[4] ? letter : '.')).join('');
  await start(page, { letters });
  await press(page, 'Carry on');
  await page.locator(`[data-clue="${vegan.number} across"]`).click();
  await page.keyboard.type('VEGAN');
  expect(await read(vegan.cells)).toBe('VEGAN');
  expect(await read(prawn.cells)).not.toContain('N');
  // And over the top of what’s there.
  await page.locator(`[data-at="${vegan.cells[0]}"]`).click();
  await page.locator(`[data-clue="${vegan.number} across"]`).click();
  await page.keyboard.type('BREAD');
  expect(await read(vegan.cells)).toBe('BREAD');
  await press(page, 'Check it');
  await page.keyboard.press('ArrowRight');
  await expect(here(page)).toBeVisible();
});

test('carries on if it was shut just after the last letter', async ({ page }) => {
  for (const stop of PUZZLES.keys()) {
    await start(page, { stop, letters: story(stop).grid.letters.map((letter) => letter ?? '.').join('') });
    await press(page, 'Carry on');
    await expect(page.getByRole('heading', { name: 'It says' })).toBeVisible();
  }
});

test('can be tapped in', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'There’s a real keyboard');
  await start(page, { stop: 1 });
  await press(page, 'Carry on');
  await press(page, 'Have a look');
  for (const letter of 'PAR') await page.locator('#keys').getByRole('button', { name: letter, exact: true }).tap();
  await expect(page.locator('#line')).toContainText('PAR');
  await page.locator('#keys').getByRole('button', { name: 'Rub out' }).tap();
  await expect(page.locator('#line')).not.toContainText('PAR');
});

test('gets the door open', async ({ page }) => {
  const { letters, last } = nearly(story(LAST));
  await start(page, { stop: LAST, letters });
  await press(page, 'Carry on');
  await page.keyboard.press(last);
  await expect(page.getByRole('dialog')).toContainText(PUZZLES[LAST]!.says);
  await press(page, 'It opens');
  await expect(page.getByRole('img', { name: /^Grandad on the loo/ })).toBeVisible();
  await press(page, /stuck/);
  await press(page, 'Leave them to it');
  expect(await kept(page)).toMatchObject({ stop: LAST + 1, done: true });
  await expect(page.getByRole('button', { name: 'Do another one' })).toBeVisible();
});

test('has more of them after that, counted once', async ({ page }) => {
  const { letters, last } = nearly(another(5));
  await start(page, { stop: LAST + 1, done: true, extra: { seed: 5, letters } });
  await press(page, 'Carry on with this one');
  await page.keyboard.press(last);
  await expect(page.getByRole('heading', { name: 'That’s that one' })).toBeVisible();
  await page.reload();
  expect(await kept(page)).toMatchObject({ more: 1, extra: null });
  await press(page, 'Do another one');
  await expect(page.locator('#grid button').first()).toBeVisible();
});

test('fits, and has a way home', async ({ page }) => {
  await start(page, { stop: 2 });
  await press(page, 'Carry on');
  await press(page, 'Have a look');
  for (const [width, height] of [[320, 568], [390, 844], [667, 375], [512, 384], [768, 1024], [820, 1180], [1280, 720], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height });
    for (const which of ['#across button', '#down button']) await page.locator(which).last().click();
    const seen = await page.evaluate(() => {
      const box = document.querySelector('#grid .here')!.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return { across: document.documentElement.scrollWidth - innerWidth, square: !!top?.closest('.here') };
    });
    expect(seen, `${width}`).toEqual({ across: 0, square: true });
  }
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '../');
});
