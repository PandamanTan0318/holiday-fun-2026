import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const WORDS = ['hey', 'nonny', 'fa', 'nowell', 'ding', 'dong', 'pan', 'pat', 'tra', 'ho', 'la', 'fum', 'wassail', 'lully', 'lullay', 'gloria', 'hosanna', 'in', 'excelsis'];
const DONE = {
  halt: { found: 1 }, bakery: { open: 1, pan: 2, pat: 1, done: 1 }, hill: { sledge: 1, goat: 1, legs: 2 }, square: { lit: 1, sung: 2 }, nursery: { shut: 1, up: 0 }, kitchen: { out: 1, dinner: 1 }, chimney: { safe: 1, open: 1, out: 3 },
};
/** Starts with some places already sorted out, and every word heard. */
async function begin(page: Page, sorted: number, more: object = {}): Promise<void> {
  const places = Object.fromEntries(Object.entries(DONE).slice(0, sorted));
  await page.evaluate((text) => localStorage.setItem('lost-in-translation:notebook', text), JSON.stringify({ places, heard: WORDS, at: Math.min(sorted, 6), ...more }));
  await page.reload();
  await page.locator('#begin').click();
}
const thing = (page: Page, id: string) => page.locator(`[data-prop="${id}"]`);
/** The art’s often moving, and the box you tap isn’t, but Playwright only looks at both together. */
async function point(page: Page, id: string, hasTouch: boolean): Promise<void> {
  await page.evaluate(() => scrollTo(0, 0));
  const { x, y, width, height } = (await thing(page, id).locator('.hit').boundingBox())!;
  if (hasTouch) await page.touchscreen.tap(x + width / 2, y + height / 2);
  else await page.mouse.click(x + width / 2, y + height / 2);
}
async function say(page: Page, words: string): Promise<void> {
  for (const word of words.split(' ')) {
    await page.locator('#words').getByRole('button', { name: new RegExp(`^${word.replace('~', '')}`) }).first().click();
    if (word.endsWith('~')) await page.locator('#phrase button').last().click();
  }
  await page.getByRole('button', { name: 'Say it' }).click();
}

test('learns some words, finds a goat and fills in a page', async ({ page, hasTouch }) => {
  await expect(page.locator('#talk')).toBeHidden();
  await page.locator('#begin').click();
  await expect(page.locator('#words button')).toHaveCount(0);
  for (const [id, words] of [['goat-1', 'hey nonny.'], ['pen', 'fa nonny!'], ['snowman', 'hey nowell!']] as const) {
    await point(page, id, hasTouch);
    await expect(page.locator('#bubble')).toHaveText(words.replace(' ', ''));
  }
  await expect(page.locator('#words button')).toHaveCount(4);
  await say(page, 'hey nonny');
  await expect(thing(page, 'goat-3')).toBeVisible();
  await expect(page.getByRole('button', { name: 'On to the bakery' })).toBeVisible();

  await page.getByRole('button', { name: 'Notes' }).click();
  const notebook = page.getByRole('dialog', { name: 'Notebook' });
  const put = (word: string) => notebook.locator(`[data-put="${word}"]`).click();
  // The wrong way round first.
  for (const word of ['nowell', 'nonny', 'hey', 'fa']) await put(word);
  await expect(page.locator('#verdict')).toContainText('2 of these are where they should be');
  await notebook.locator('[data-drawing="hey"]').click();
  await put('hey');
  await expect(notebook.locator('[data-drawing="nonny"]')).toHaveAttribute('aria-pressed', 'true');
  await put('nonny');
  await expect(page.locator('#verdict')).toContainText('in ink now');
  await page.keyboard.press('Escape');
  await expect(page.locator('#words')).toContainText('goat');
  await page.reload();
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(thing(page, 'goat-3')).toBeVisible();
});

test('can be played from the keyboard', async ({ page }) => {
  await page.locator('#begin').press('Enter');
  await thing(page, 'goat-1').press('Enter');
  await expect(page.locator('#bubble')).toContainText('nonny');
  await expect(thing(page, 'goat-1')).toBeFocused();
  await page.locator('[data-word="hey"]').press('Enter');
  await page.locator('[data-word="nonny"]').press('Enter');
  await page.locator('#say').press('Enter');
  await expect(page.locator('#on')).toBeVisible();
});

test('gives a hint, and then gives in', async ({ page }) => {
  await begin(page, 5);
  await page.getByRole('button', { name: 'I’m stuck' }).click();
  await expect(page.locator('#news')).toContainText('There are two geese');
  await page.waitForTimeout(650);
  await page.getByRole('button', { name: 'I’m stuck' }).click();
  await expect(page.locator('#news')).toContainText('fa gloria in excelsis');
  await say(page, 'fa gloria in excelsis');
  await expect(page.locator('#news')).toContainText('The little one’s hurt');
  await say(page, 'fa gloria~ in excelsis');
  await expect(thing(page, 'oven')).toHaveAttribute('aria-label', /nothing in it/);
});

test('gets everybody out, and has dinner', async ({ page }) => {
  await begin(page, 6);
  await say(page, 'fa fum');
  await say(page, 'ding');
  await say(page, 'tra pat pat pat');
  await page.getByRole('button', { name: 'Go in to dinner' }).click();
  const dinner = page.getByRole('dialog');
  const next = page.locator('#next');
  await page.waitForTimeout(400);
  await next.click();
  for (let i = 0; i < 9; i++) {
    await expect(dinner).toContainText(`${i + 1} of 9`);
    await expect(dinner.locator('.means')).toHaveCount(0);
    await page.waitForTimeout(400);
    await next.click();
    await expect(dinner.locator('.means')).toBeVisible();
    await page.waitForTimeout(400);
    await next.click();
  }
  await expect(dinner).toContainText('The Society has asked for your report');
  await page.waitForTimeout(400);
  await next.click();
  await expect(dinner).toBeHidden();
  await page.getByRole('button', { name: 'Notes' }).click();
  await expect(page.getByRole('button', { name: 'Dinner again' })).toBeVisible();
});

test('every place can be visited, and everything pointed at', async ({ page }) => {
  await begin(page, 7);
  for (let i = 0; i < 7; i++) {
    const ids = await page.locator('.prop').evaluateAll((props) => props.map((prop) => prop.getAttribute('data-prop')!));
    for (const id of ids) {
      await thing(page, id).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#news')).not.toHaveText('');
    }
    if (i < 6) await page.getByRole('button', { name: 'Back down the village' }).click();
  }
  await expect(page.locator('#name')).toHaveText('The halt');
});

test('fits on small phones, either way up', async ({ page }) => {
  await begin(page, 6);
  await say(page, 'gloria~ gloria~ in excelsis hosanna nowell');
  for (const word of ['gloria', 'excelsis', 'hosanna', 'gloria']) await page.locator(`[data-word="${word}"]`).click();
  await page.locator('#phrase button').last().click();
  for (const [width, height] of [[568, 320], [320, 568]] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => scrollTo(0, 0));
    for (const name of ['Say it', 'Notes', 'Back to the home page']) await expect(page.getByRole(name.startsWith('Back') ? 'link' : 'button', { name })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
