import { expect, test, type Page } from '@playwright/test';
import { begin, free, make, PLANS, SHED, worthAt, type City, type Move } from '../src/plan';
import { BLANK, DRAWER_AS, type Drawer } from '../src/store';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

/** Plays sensibly, or as badly as possible, until something’s so. */
function play(until: (city: City) => boolean, { keep = true, badly = false } = {}): Move[] {
  const moves: Move[] = [];
  let city = begin(BLANK.seed);
  while (!until(city)) {
    let best: Move = { do: 'shed', keep };
    let most = -Infinity;
    if (!city.asking)
      city.hand.forEach((id, card) =>
        city.plots.forEach((_, at) => {
          const worth = worthAt(city, id, at) * (badly ? -1 : 1);
          if (free(city, at) && worth > most) [most, best] = [worth, { do: 'build', card, at }];
        }),
      );
    city = make(city, best, BLANK.seed);
    moves.push(best);
  }
  return moves;
}
async function turnUp(page: Page, some: Partial<Drawer>): Promise<void> {
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [DRAWER_AS, JSON.stringify({ ...BLANK, ...some })]);
  await page.reload();
}
const drawer = (page: Page): Promise<Drawer> => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}') as Drawer, DRAWER_AS);
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();

test('builds something, and takes it back', async ({ page, hasTouch }) => {
  await press(page, 'See the plans');
  await expect(page.getByRole('heading', { name: 'Plan one' })).toBeVisible();
  await press(page, 'Start building');
  const plot = page.locator('#plots .can').first();
  const where = await plot.getAttribute('data-at');
  if (hasTouch) {
    // A look first, and then it’s built.
    await plot.tap();
    await expect(page.locator('#approve')).toBeVisible();
    expect((await drawer(page)).moves ?? []).toHaveLength(0);
    await plot.tap();
  } else await plot.click();
  await expect(page.locator('#approval')).toContainText('5 to go');
  expect((await drawer(page)).moves).toEqual([{ do: 'build', card: 0, at: Number(where) }]);
  await expect(page.locator('#approve')).toBeHidden();
  await press(page, 'Take it back');
  await expect(page.locator('#approval')).toContainText('6 to go');
});

test('can be played with a keyboard', async ({ page }) => {
  await press(page, 'See the plans');
  await press(page, 'Start building');
  await expect(page.locator(`#plots [data-at="${SHED}"]`)).toBeFocused();
  await page.keyboard.press('2');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator(`#plots [data-at="${SHED - 1}"]`)).toBeFocused();
  await expect(page.locator(':focus')).toHaveAccessibleName(/would be worth/);
  await page.keyboard.press('Enter');
  expect((await drawer(page)).moves).toEqual([{ do: 'build', card: 1, at: SHED - 1 }]);
  await page.locator('#refuse').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#refuse')).toBeDisabled();
  await expect(page.locator('#plots button:focus')).toHaveCount(1);
});

test('does a plan again when it falls short', async ({ page }) => {
  await turnUp(page, { moves: play((city) => city.lost, { badly: true }) });
  await press(page, 'Carry on');
  await expect(page.getByRole('heading', { name: 'Not approved' })).toBeVisible();
  await press(page, 'Do this plan again');
  await expect(page.getByRole('heading', { name: 'Plan one' })).toBeVisible();
  expect((await drawer(page)).moves).toHaveLength(0);
});

test('has the shed down, if that’s what you want', async ({ page }) => {
  const moves = play((city) => city.asking);
  await turnUp(page, { moves });
  await press(page, 'Carry on');
  await expect(page.getByRole('heading', { name: 'About the shed' })).toBeVisible();
  await press(page, /^Knock it down/);
  await expect(page.getByRole('heading', { name: 'Plan two' })).toBeVisible();
  expect((await drawer(page)).moves).toEqual([...moves, { do: 'shed', keep: false }]);
});

for (const keep of [true, false])
  test(`gets to the 24th ${keep ? 'with the shed' : 'without it'}`, async ({ page }) => {
    await turnUp(page, { moves: play((city) => city.plan >= PLANS, { keep }) });
    await press(page, 'Carry on');
    await expect(page.locator('#line')).toContainText('Everybody’s been counted');
    const morning = page.getByRole('button', { name: 'In the morning' });
    for (let i = 0; i < 9 && !(await morning.isVisible()); i += 1) await press(page, 'Go on');
    await morning.click();
    const verse = page.locator('.sung');
    await expect(verse).toContainText('Once in royal David’s city');
    await (keep ? expect(verse) : expect(verse).not).toContainText('cattle shed');
    const kept = await drawer(page);
    expect(kept).toMatchObject({ built: 1, moves: [] });
    expect(kept.ended).toHaveLength(1);
    await press(page, 'Where it happened');
    await expect(page.locator('.places canvas')).toHaveCount(1);
    await press(page, 'Back');
    await expect(verse).toBeVisible();
    await press(page, 'Build another city');
    await expect(page.getByRole('heading', { name: 'Plan one' })).toBeVisible();
  });

test('shows the whole night without anything on top of it', async ({ page }) => {
  const moves = play((city) => city.plan >= PLANS);
  for (const [width, height] of [[320, 568], [667, 375], [390, 844], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await turnUp(page, { moves });
    await press(page, 'Carry on');
    const [model, line, on] = [(await page.locator('#model').boundingBox())!, (await page.locator('#line').boundingBox())!, (await page.locator('#on').boundingBox())!];
    expect(line.y >= model.y + model.height || line.x >= model.x + model.width).toBe(true);
    expect(on.y + on.height).toBeLessThanOrEqual(height);
    expect(model.height).toBeGreaterThan(150);
  }
});

test('fits across the screen, and goes home', async ({ page }) => {
  await press(page, 'See the plans');
  await press(page, 'Start building');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page.locator('#city-council .note')).toBeHidden();
});
