import { expect, test, type Page } from '@playwright/test';
import { PICTURES } from '../src/pictures';
import { BLANK, type Diary, DIARY_AS } from '../src/store';
import { MONTHS, plan } from '../src/year';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const ids = plan(0, {});
const titled = (id: string) => PICTURES.find((each) => each.id === id)!;
/** Turns up with some of the year already gone. */
async function turnUp(page: Page, some: Partial<Diary>): Promise<void> {
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [DIARY_AS, JSON.stringify({ ...BLANK, plan: ids, ...some })]);
  await page.reload();
  await page.locator('#begin').click();
}
const diary = (page: Page): Promise<Diary> => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}') as Diary, DIARY_AS);
const say = (page: Page, title: string) => page.locator('#choices').getByRole('button', { name: title, exact: true });

test('clears up a square at a time, and says what it is', async ({ page }) => {
  await page.getByRole('button', { name: 'Happy New Year' }).click();
  await expect(page.locator('#month')).toHaveText('January');
  await expect(page.locator('#worth')).toContainText('6 more squares');
  await page.locator('#picture').click({ position: { x: 60, y: 60 } });
  await page.locator('#picture').click({ position: { x: 160, y: 160 } });
  await expect(page.locator('#worth')).toContainText('4 more squares');
  const picture = titled(ids[0]!);
  await say(page, picture.title).click();
  await expect(page.locator('#whose')).toContainText(picture.title);
  await expect(page.locator('#says')).toContainText(picture.went);
  await expect(page.locator('#clarity')).toHaveText('32 × 18');
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'On to February' }).click();
  await expect(page.locator('#month')).toHaveText('February');
  await page.reload();
  await page.getByRole('button', { name: 'Carry on with February' }).click();
  await expect(page.locator('#month')).toHaveText('February');
});

test('remembers what you’ve seen and said, however often you come back', async ({ page }) => {
  await turnUp(page, {});
  const picture = titled(ids[0]!);
  await page.locator('#picture').click({ position: { x: 60, y: 60 } });
  await say(page, picture.fakes[0]).click();
  await expect(page.locator('#says')).toContainText(picture.fakes[0]);
  await page.reload();
  await page.locator('#begin').click();
  await expect(say(page, picture.fakes[0])).toBeDisabled();
  await expect(page.locator('#worth')).toContainText('39 more squares');
  await say(page, picture.fakes[1]).click();
  await expect(page.locator('#whose')).toContainText(picture.title);
  expect((await diary(page)).got).toEqual([0]);
});

test('can be done from the keyboard, and says what’s there', async ({ page }) => {
  await turnUp(page, {});
  await expect(page.locator('#month')).toHaveText('January');
  await page.locator('#picture').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#where')).toHaveText(/^[a-z ]+, a quarter of it, 75 across, 25 down$/);
  for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
  await expect(page.locator('#where')).toContainText('as small as they come');
  await page.keyboard.press('Enter');
  await expect(page.locator('#says')).toContainText('any smaller');
  await expect(page.locator('#worth')).toContainText('1 more square ');
  await page.keyboard.press('1');
  await expect.poll(async () => (await page.locator('#choices .wrong').count()) + (await page.locator('#choices .right').count())).toBe(1);
  await expect.poll(() => page.evaluate(() => document.querySelector('#panel')!.contains(document.activeElement))).toBe(true);
});

test('stands back at the end of the year, and starts another', async ({ page }) => {
  await turnUp(page, { got: MONTHS.map(() => 3), best: { cat: 3 } });
  await expect(page.locator('#whose')).toContainText('Stand back');
  await say(page, 'A baked potato').click();
  await say(page, 'Me, squinting').click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'How clear was it?' }).click();
  await expect(page.locator('#whose')).toHaveText('The year came out at 3840 × 2160');
  await page.waitForTimeout(400);
  await page.locator('#next').click();
  await page.reload();
  // It stays that clear until the next one.
  await expect(page.locator('#clarity')).toHaveText('3840 × 2160');
  await page.getByRole('button', { name: 'Who’s who' }).click();
  await expect(page.locator('#wholes li')).toHaveCount(1);
  await expect(page.locator('#people li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Another New Year' }).click();
  await expect(page.locator('#month')).toHaveText('January');
  expect(await diary(page)).toMatchObject({ years: 1, got: [], clearest: 36, wholes: ['you'] });
});

for (const [width, height] of [[320, 568], [360, 640], [568, 320], [667, 375]] as const)
  test(`can all be reached at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await turnUp(page, { got: Array(11).fill(3) as number[] });
    await expect(page.locator('#month')).toHaveText('December');
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await wide()).toBe(0);
    await say(page, titled(ids[11]!).title).click();
    await expect(page.locator('#clarity')).toHaveText('3840 × 2160');
    // What’s next is on the screen without looking for it.
    await expect(page.locator('#next')).toBeInViewport({ ratio: 0.9 });
    expect(await wide()).toBe(0);
  });
