import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});
test.afterEach(() => expect(problems).toEqual([]));

const SAVED_AS = 'we-three-kings:tin';
const IDS = ['dec-25', 'dec-26', 'dec-27', 'dec-28', 'dec-29', 'dec-30', 'dec-31', 'jan-1', 'jan-2', 'jan-3', 'jan-4', 'jan-5'];
async function open(page: Page, done = 0): Promise<void> {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
    // The same shuffles every time.
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  }, [SAVED_AS, JSON.stringify(Object.fromEntries(IDS.slice(0, done).map((id) => [id, { matches: 20, fair: true }])))]);
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
}
/** Do whatever Gran’s looking at, until there’s nothing left. */
async function clear(page: Page): Promise<void> {
  await expect(async () => {
    if ((await page.locator('body').getAttribute('data-stage')) === 'play') {
      await page.getByRole('button', { name: 'Ask Gran' }).click({ timeout: 1000 });
      await page.locator('.look').dispatchEvent('click', {}, { timeout: 1000 });
    }
    await expect(page.locator('body')).toHaveAttribute('data-stage', 'end', { timeout: 20 });
  }).toPass({ timeout: 60000, intervals: [10] });
  // A press straight after it finishes is ignored.
  await page.waitForTimeout(350);
}

test('Christmas night, with a bit of help', async ({ page }) => {
  test.setTimeout(90000);
  await open(page);
  await expect(page.getByRole('button', { name: 'Boxing Day' })).toBeDisabled();
  await page.getByRole('button', { name: 'Deal' }).click();
  await clear(page);
  await expect(page.getByText('Beginner’s luck.')).toBeVisible();
  await page.getByRole('button', { name: 'Boxing Day' }).click();
  await expect(page.getByRole('heading', { name: 'Boxing Day: a box' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Christmas night, done', exact: true })).toBeVisible();
});

test('turning one over, taking it back and looking in the lid', async ({ page, hasTouch }) => {
  await open(page, 3);
  await page.getByRole('button', { name: 'Deal' }).click();
  await expect(page.locator('#tally')).toContainText('0 matches');
  const pack = page.getByRole('button', { name: /^Turn one over/ });
  await expect(pack).toHaveAccessibleName(/19 left/);
  await pack.click();
  await expect(pack).toHaveAccessibleName(/18 left/);
  // A press straight after the buttons change is ignored.
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Take it back' }).click();
  await expect(pack).toHaveAccessibleName(/19 left/);
  await page.getByRole('button', { name: 'The lid' }).click();
  await expect(page.getByRole('dialog', { name: 'In the lid of the tin' })).toContainText('Auntie Jean');
  await page.getByRole('button', { name: 'Put the lid back' }).click();
  if (!hasTouch) {
    await page.keyboard.press('d');
    await expect(pack).toHaveAccessibleName(/18 left/);
    await page.keyboard.press('u');
    await expect(pack).toHaveAccessibleName(/19 left/);
  }
  await page.getByRole('button', { name: 'Put the cards away' }).click();
  await expect(page.getByRole('heading', { name: 'The twenty-eighth: the dog' })).toBeVisible();
});

test('a card by hand, from the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  await open(page);
  await page.getByRole('button', { name: 'Deal' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.card.free').first()).toBeVisible();
  // Turn them over until there’s a card to be had, then go along to it.
  for (let i = 0; i < 22 && !(await page.locator('button.look').count()); i++) {
    await page.keyboard.press('a');
    if (await page.locator('#deck.look').count()) await page.keyboard.press('d');
    else break;
  }
  const wanted = await page.locator('button.look').getAttribute('data-at');
  await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowLeft');
  for (let i = 0; i < 12 && (await page.evaluate(() => (document.activeElement as HTMLElement).dataset.at)) !== wanted; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator(`.card[data-at="${wanted!}"]`)).toHaveClass(/gone/);
  await expect(page.locator('#tally')).toContainText('1 match');
});

test('Twelfth Night, and what’s in the purse', async ({ page }) => {
  test.setTimeout(90000);
  await open(page, 11);
  await page.getByRole('button', { name: 'Deal' }).click();
  await clear(page);
  await expect(page.getByText('Pass me my purse.')).toBeVisible();
  // Going off now and coming back finds her still waiting.
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
  await page.getByRole('button', { name: 'Pass her the purse' }).click();
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Pass her the purse' }).click();
  await page.getByRole('button', { name: 'The king of hearts' }).click();
  await expect(page.getByText('That’s the table clear.')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVED_AS)).toContain('jan-5');
});

test('fits every screen', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes are set here');
  await open(page, 11);
  for (const stage of ['title', 'play']) {
    if (stage === 'play') await page.getByRole('button', { name: 'Deal' }).click();
    for (const [width, height] of [[320, 568], [390, 664], [390, 844], [568, 320], [844, 390], [768, 1024], [1093, 500], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(450);
      const out = await page.evaluate(() => [...document.querySelectorAll('.card, #deck, #acts button, .knob, #says')].filter((part) => {
        const box = part.getBoundingClientRect();
        return box.width && (box.top < -3 || box.left < -3 || box.right > innerWidth + 3 || box.bottom > innerHeight + 3);
      }).map((part) => part.id || part.className));
      expect(out, `${stage} at ${width}x${height}`).toEqual([]);
      // Nothing’s behind the panel, and there’s room to read a line or two.
      const [felt, says, card] = [(await page.locator('#felt').boundingBox())!, (await page.locator('#says').boundingBox())!, (await page.locator('.card').first().boundingBox())!];
      expect(says.height, `${stage} at ${width}x${height}`).toBeGreaterThan(30);
      expect(felt.height, `${stage} at ${width}x${height}`).toBeGreaterThan(100);
      if (stage === 'play') expect(card.width, `${width}x${height}`).toBeGreaterThan(30);
    }
  }
});
