import { expect, test, type Page } from '@playwright/test';
import { BLANK, RECORD_AS, type Record_, type Sitting } from '../src/store';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

/** Turns up part way through the case. */
async function turnUp(page: Page, some: Partial<Record_>): Promise<void> {
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [RECORD_AS, JSON.stringify({ ...BLANK, ...some })]);
  await page.reload();
}
const record = (page: Page): Promise<Record_> => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}') as Record_, RECORD_AS);
const can = (page: Page) => page.locator('#stones .can');
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' }).click();
/** The lychgate, with only one place left that matters. */
const last: Sitting = { wall: 'lychgate', mistletoe: false, hearing: -1, you: 'both', level: 'gentle', gifts: { ivy: ['far', 'line', 'more', 'keep'], holly: ['shut'] }, seed: 1, steps: [] };

test('grows a leaf, waits for the holly, and takes it back', async ({ page }) => {
  await press(page, 'Begin the hearing');
  await expect(page.getByRole('heading', { name: 'The Lychgate' })).toBeVisible();
  await press(page, 'Start growing');
  await expect(page.locator('#status')).toHaveText('One leaf to grow, next to your own.');
  await expect(page.locator('#back')).toBeDisabled();
  await can(page).first().click();
  await expect(page.locator('#status')).toHaveText('The holly’s growing.');
  await expect(page.locator('#status')).toHaveText('Two leaves to grow, next to your own.');
  await expect(page.locator('#heard')).toContainText(/The holly grew .* The holly grew .* Your turn: two leaves to grow\. Ivy \d, holly \d\./);
  expect((await record(page)).sitting?.steps).toHaveLength(3);
  await page.locator('#back').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#back')).toBeDisabled();
  await expect(page.locator('#stones button:focus')).toHaveCount(1);
  await expect(page.locator('#status')).toHaveText('One leaf to grow, next to your own.');
  expect((await record(page)).sitting?.steps).toHaveLength(0);
});
test('keeps your place', async ({ page }) => {
  await press(page, 'Begin the hearing');
  await press(page, 'Start growing');
  await can(page).first().click();
  await expect(page.locator('#status')).toHaveText('Two leaves to grow, next to your own.');
  const before = await page.locator('#stones button').evaluateAll((all) => all.map((each) => each.getAttribute('aria-label')));
  await page.reload();
  await press(page, 'Carry on at The Lychgate');
  await expect(page.locator('#says')).toContainText('I kept your place');
  expect(await page.locator('#stones button').evaluateAll((all) => all.map((each) => each.getAttribute('aria-label')))).toEqual(before);
});
test('can be played to the end, by two people', async ({ page }) => {
  await press(page, 'Open court');
  await press(page, 'Start growing');
  for (let i = 0; i < 80 && (await page.locator('#onward').isHidden()); i += 1) {
    if (await page.locator('#rest').isVisible()) await page.locator('#rest').click();
    else await can(page).first().click();
  }
  await expect(page.locator('#status')).toContainText(/The (ivy|holly) has it, \d to \d\./);
  // Something happening in another tab doesn’t bring it back.
  await page.evaluate((key) => dispatchEvent(new StorageEvent('storage', { key, newValue: localStorage.getItem(key) })), RECORD_AS);
  await expect(page.locator('#onward')).toBeVisible();
  await press(page, 'Back to open court');
  await expect(page.getByRole('heading', { name: 'Open court' })).toBeVisible();
  expect(await record(page)).toMatchObject({ won: 0, open: null });
});
test('uses a verse, from the keyboard', async ({ page }) => {
  await turnUp(page, { open: last });
  await press(page, 'Carry on in open court');
  await press(page, /^Grudge/);
  await expect(page.locator('#status')).toHaveText('Ivy: three leaves to grow.');
  await press(page, /^Berry/);
  await expect(page.locator('#status')).toHaveText('Choose anywhere there’s room.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#status')).toHaveText('Ivy: three leaves to grow.');
  await press(page, /^Tendril/);
  await page.locator('#stones [tabindex="0"]').focus();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('#ivy-gifts')).toContainText('TendrilUsed.');
  await expect(page.locator('#stones [aria-label*=": ivy"]')).toHaveCount(4);
  // Up, over the window, and back down again.
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(key);
  await expect(page.locator('#stones button:focus')).toHaveAttribute('aria-label', /^Line 8, stone 4/);
});
test('writes a verse, which it can use next time', async ({ page }) => {
  await turnUp(page, { won: 1 });
  await press(page, 'Write yourself a verse');
  await page.waitForTimeout(500);
  await press(page, /as long as any queue/);
  await expect(page.getByRole('heading', { name: 'The Rising Sun' })).toBeVisible();
  expect((await record(page)).verses).toEqual(['tendril']);
  await press(page, 'The carol');
  await expect(page.locator('.carol')).toContainText('it starts to climb you too');
  await expect(page.locator('.carol .none')).toHaveCount(3);
  await press(page, 'Back');
  await press(page, 'On to The Rising Sun');
  await press(page, 'Start growing');
  await expect(page.getByRole('button', { name: /^Tendril/ })).toBeEnabled();
});
test('a double click doesn’t choose a verse', async ({ page }) => {
  await turnUp(page, { won: 1 });
  await page.getByRole('button', { name: 'Write yourself a verse' }).evaluate((button: HTMLElement) => {
    button.click();
    document.querySelector<HTMLElement>('.verse')!.click();
  });
  await expect(page.locator('.verse')).toHaveCount(2);
  expect((await record(page)).verses).toEqual([]);
});
test('has an ending', async ({ page }) => {
  await turnUp(page, { won: 6, verses: ['grudge', 'seed', 'root', 'tendril'] });
  await press(page, 'Hear the judgment');
  await expect(page.locator('#paper')).toContainText('The ivy isn’t a tree');
  await page.waitForTimeout(500);
  await press(page, /^Share it/);
  await expect(page.locator('.carol')).toContainText('take turns to wear the crown');
  await press(page, 'Sing it');
  await expect(page.locator('.carol .now')).toHaveCount(1);
  await press(page, 'Stop');
  await press(page, 'Is that everybody?');
  await expect(page.locator('.letter')).toContainText('The Mistletoe');
  await press(page, 'Go to open court');
  await page.getByRole('radio', { name: 'Let it in' }).check({ force: true });
  await page.getByRole('radio', { name: 'You’re the holly' }).check({ force: true });
  await page.getByRole('radio', { name: 'The Crown' }).check({ force: true });
  await press(page, 'Start growing');
  await expect(page.locator('#says')).toContainText('isn’t speaking to you');
  await expect(page.locator('#status')).toHaveText(/^Two leaves to grow/);
});
test('a wall that’s been left waits for you, and doesn’t hold anything else up', async ({ page }) => {
  await turnUp(page, { won: 2, verses: ['tendril', 'seed'], open: last });
  await press(page, 'On to The Running Deer');
  await press(page, 'Start growing');
  await press(page, 'Leave the wall');
  await expect(page.getByRole('button', { name: 'Carry on at The Running Deer' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Carry on in open court' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open court', exact: true })).toBeVisible();
});
test('fits on small screens', async ({ page }) => {
  for (const [width, height] of [[320, 568], [844, 390]] as const) {
    await page.setViewportSize({ width, height });
    await turnUp(page, { won: 6, verses: ['tendril', 'seed', 'root', 'shadow'], verdict: 'take', open: { ...last, wall: 'crown' } });
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await wide()).toBeLessThanOrEqual(0);
    await press(page, 'Carry on in open court');
    expect(await wide()).toBeLessThanOrEqual(0);
    const stone = await can(page).first().boundingBox();
    expect(stone!.width).toBeGreaterThan(24);
    await page.getByRole('link', { name: 'Back to the home page' }).isVisible();
  }
});
