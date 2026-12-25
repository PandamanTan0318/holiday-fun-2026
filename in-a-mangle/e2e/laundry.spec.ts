import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const IDS = ['pym', 'ships', 'ear', 'sky', 'reunion', 'ant', 'house', 'deer', 'pudding', 'mouse', 'scarf', 'shed', 'quarrel', 'geese', 'hush', 'mother', 'soot', 'kittens', 'rudolph', 'cot'];
const NOTES = ['sky', 'house', 'scarf', 'geese', 'soot', 'rudolph'];
/** Starts with the first so many folded, and everything read. */
async function begin(page: Page, folded: number, more: object = {}): Promise<void> {
  const folds = Object.fromEntries(IDS.slice(0, folded).map((id) => [id, 9]));
  await page.evaluate((text) => localStorage.setItem('in-a-mangle:tickets', text), JSON.stringify({ folds, at: Math.min(folded, 19), notes: NOTES, ...more }));
  await page.reload();
  await page.locator('#begin').click();
}
const ready = (page: Page) => page.locator('#press[aria-disabled="false"]');
/** What’s pressed straight after a job’s put down is taken for the second half of a double tap. */
const settle = (page: Page) => page.waitForTimeout(450);
async function followHints(page: Page): Promise<void> {
  await settle(page);
  for (let step = 0; step < 8 && !(await ready(page).count()); step += 1) {
    await page.locator('#stuck').click();
    if (/urn it over/.test((await page.locator('#news').textContent())!)) await page.locator('#over').click();
    else await page.locator('#table').press('Enter');
    await page.waitForTimeout(500);
  }
  await expect(ready(page)).toBeVisible();
}
async function wind(page: Page): Promise<void> {
  await page.locator('#handle').dispatchEvent('click');
  await expect(page.locator('#next')).toBeVisible({ timeout: 25_000 });
  await settle(page);
}
/** Drags from one place on the table to another, in parts of its width and height. */
async function drag(page: Page, from: readonly [number, number], to: readonly [number, number]): Promise<void> {
  const box = (await page.locator('#table').boundingBox())!;
  await page.mouse.move(box.x + box.width * from[0], box.y + box.height * from[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * to[0], box.y + box.height * to[1], { steps: 6 });
  await page.mouse.up();
}

test('a handkerchief is folded by hand, mangled, and the next one comes', async ({ page }) => {
  await page.locator('#begin').click();
  await expect(page.locator('#who')).toHaveText('Mr Pym');
  await settle(page);
  // It says why it can’t, so it can be pressed when it’s not ready.
  await page.locator('#press').click({ force: true });
  await expect(page.locator('#news')).toContainText('Still wanted: three robins and no gravy');
  // The gravy’s bottom right, and the cloth’s square and in the middle.
  const box = (await page.locator('#table').boundingBox())!;
  const size = Math.min((box.width - 24) / 3, (box.height - 24) / 3, 190);
  const at = (x: number, y: number) => [0.5 + (x * size) / box.width, 0.5 + (y * size) / box.height] as const;
  await drag(page, at(1.2, 1.2), at(-0.1, -0.1));
  await expect(ready(page)).toBeVisible();
  await expect(page.locator('#folds')).toContainText('1 fold.');
  await page.locator('#press').click();
  await wind(page);
  await expect(page.locator('#said')).toContainText('Do you do ties?');
  await page.locator('#next').click();
  await expect(page.locator('#who')).toHaveText('Captain Hollis (retired)');
});

test('a held key on the handle doesn’t press what comes after it', async ({ page }) => {
  await page.locator('#begin').click();
  await followHints(page);
  await page.locator('#press').click();
  await page.locator('#handle').focus();
  await page.keyboard.down('Enter');
  await expect(page.locator('#next')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  await page.keyboard.down('Enter');
  await expect(page.locator('#next')).toBeVisible();
  await page.keyboard.up('Enter');
  await page.waitForTimeout(450);
  await page.keyboard.press('Enter');
  await expect(page.locator('#who')).toHaveText('Captain Hollis (retired)');
});

test('undo, shaking out and turning over all work, and hints follow through a pleat', async ({ page }) => {
  await begin(page, 7);
  await expect(page.locator('#who')).toHaveText('Lord Tarrant’s estate');
  await followHints(page);
  await expect(page.locator('#aloud')).toContainText('the letters D E E R');
  await page.locator('#undo').click();
  await expect(page.locator('#folds')).toContainText('1 fold.');
  await page.waitForTimeout(450);
  await page.locator('#over').click();
  await page.waitForTimeout(450);
  await page.locator('#shake').click();
  await expect(page.locator('#folds')).toContainText('0 folds.');
  await expect(page.locator('#undo')).toHaveAttribute('aria-disabled', 'true');
});

test('a note comes under the door once, and isn’t lost by folding it again', async ({ page }) => {
  await begin(page, 3, { notes: [] });
  await followHints(page);
  await page.locator('#press').click();
  await wind(page);
  await page.locator('#next').click();
  await expect(page.locator('#note')).toContainText('your machine is singing');
  await page.locator('#pocket').click();
  await expect(page.locator('#who')).toHaveText('The Prewetts');
});

test('lost property comes with a photograph, and folding one again is only that one', async ({ page }) => {
  await begin(page, 5);
  await page.locator('#open-tickets').click();
  await page.locator('#rummage').click();
  await expect(page.locator('#photo')).toBeVisible();
  const what = await page.locator('#what').textContent();
  for (let go = 0; go < 2; go += 1) {
    await followHints(page);
    await page.locator('#press').click();
    await wind(page);
    if (go === 0) await page.locator('#again').click();
    await expect(page.locator('#what')).toHaveText(what!);
  }
  await page.locator('#open-tickets').click();
  await expect(page.locator('#basket-says')).toContainText('1 folded');
});

test('the last ticket ends the night, and the handle stops the crying', async ({ page }) => {
  await begin(page, 20);
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'night');
  await wind(page);
  await expect(page.locator('#said')).toContainText('It’s Christmas Day');
  await page.locator('#next').click();
  await expect(page.locator('#tickets')).toBeVisible();
  await expect(page.locator('#tally')).toContainText('20 of 20');
});

for (const [wide, tall] of [[320, 568], [568, 320], [768, 1024]] as const) {
  test(`nothing runs off the side at ${wide} by ${tall}`, async ({ page }) => {
    await page.setViewportSize({ width: wide, height: tall });
    for (const folded of [8, 19]) {
      await begin(page, folded);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(wide);
      await page.locator('#press').scrollIntoViewIfNeeded();
      await expect(page.locator('#press')).toBeInViewport();
    }
  });
}
