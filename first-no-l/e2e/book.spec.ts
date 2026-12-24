import { expect, test, type Page } from '@playwright/test';
import { PAGES } from '../src/pages';
import { begin, solve, type Move } from '../src/rules';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const thing = (page: Page, id: string) => page.locator(`[data-thing="${id}"]`);
async function make(page: Page, move: Move): Promise<void> {
  await thing(page, move.thing).click();
  await page.locator(move.gap === 'take' ? '#word .ell' : `[data-gap="${move.gap}"]`).click();
}
async function openPage(page: Page, id: string): Promise<void> {
  await page.evaluate((pages) => localStorage.setItem('first-no-l:book', JSON.stringify({ words: ['COLD'], pages })), PAGES.map((one) => one.id));
  await page.reload();
  await page.getByRole('button', { name: 'Choose a page' }).click();
  await page.locator(`[data-open="${PAGES.findIndex((one) => one.id === id)}"]`).click();
}

test('reads from the cover to the end', async ({ page }) => {
  test.slow();
  await page.getByRole('button', { name: 'Begin' }).click();
  for (const [index, one] of PAGES.entries()) {
    await expect(page.locator('#name')).toHaveText(`${index + 1}. ${one.name}`);
    for (const move of solve(one, begin(one))!) await make(page, move);
    if (index < PAGES.length - 1) await page.getByRole('button', { name: 'Go on' }).click();
  }
  await expect(page.locator('#means')).toContainText('You found 92 of the 103 words');
  await expect(page.locator('#parade span').first()).toBeVisible();
  // Nothing spoils the ending.
  await thing(page, 'sign').click();
  await expect(page.locator('#means')).toContainText('You found 92');
  await page.setViewportSize({ width: 700, height: 1000 });
  await expect(page.locator('#parade')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close the book' }).click();
  await expect(page.getByRole('button', { name: 'Read it again' })).toBeFocused();
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page.locator('#first-no-l .note')).toHaveText('92 of 103 words found');
});

test('takes an L, puts it back, and says why not', async ({ page }) => {
  await page.getByRole('button', { name: 'Begin' }).click();
  await thing(page, 'poor').click();
  await expect(page.locator('#means')).toContainText('since October');
  await page.getByRole('button', { name: 'Take the L out' }).click();
  await expect(thing(page, 'poor')).toHaveAccessibleName('COD');
  await expect(page.getByRole('img', { name: 'One L in the pocket' })).toBeVisible();
  await page.getByRole('button', { name: 'Put an L at the front' }).click();
  await expect(page.locator('#speech')).toContainText('LCOD');
  await page.getByRole('button', { name: 'Put an L between the C and the O' }).click();
  await expect(thing(page, 'poor')).toHaveAccessibleName('CLOD');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(thing(page, 'poor')).toHaveAccessibleName('COD');
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(thing(page, 'poor')).toHaveAccessibleName('COLD');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('can be read with a keyboard, and keeps its place', async ({ page }) => {
  await page.getByRole('button', { name: 'Begin' }).press('Enter');
  await thing(page, 'plants').press('Enter');
  await page.getByRole('button', { name: 'Take the L out' }).press('Enter');
  await expect(page.locator('.gap').first()).toBeFocused();
  await thing(page, 'hoe').focus();
  await page.setViewportSize({ width: 1300, height: 600 });
  await page.setViewportSize({ width: 600, height: 1000 });
  await expect(page.locator('#sheet')).toHaveClass('tall');
  await expect(thing(page, 'hoe')).toBeFocused();
});

test('has a hint that always leads on', async ({ page }) => {
  await openPage(page, 'yard');
  const poor = page.getByRole('button', { name: 'Ask Poor' });
  // Presses right after a page opens are taken for the end of a double click.
  await page.waitForTimeout(500);
  await poor.click();
  await expect(page.locator('#speech')).toHaveText('Poor I keep looking at the BLOW.');
  await poor.click();
  await expect(page.locator('#speech')).toContainText('There’s an L in it');
  await page.getByRole('button', { name: 'Take the L out' }).click();
  await expect(thing(page, 'wind')).toHaveAccessibleName('BOW');
});

for (const [width, height] of [[568, 320], [320, 568], [390, 844], [1280, 720], [2560, 1080]] as const) {
  test(`fits ${width} by ${height}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await expect(page.getByRole('button', { name: 'Begin' })).toBeInViewport({ ratio: 1 });
    for (const one of ['flood', 'inn', 'stable']) {
      await openPage(page, one);
      for (const move of solve(PAGES.find((each) => each.id === one)!, begin(PAGES.find((each) => each.id === one)!))!) {
        // A press lands on the name, which is never covered up.
        await thing(page, move.thing).locator('.tag').click();
        await page.locator(move.gap === 'take' ? '#word .ell' : `[data-gap="${move.gap}"]`).click();
      }
      await expect(page.getByRole('button', { name: 'Go on' })).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

test('keeps the letters where they are when somebody speaks', async ({ page }) => {
  for (const [width, height] of [[390, 844], [320, 568], [568, 320]] as const) {
    await page.setViewportSize({ width, height });
    await openPage(page, 'gate');
    await thing(page, 'fight').click();
    const top = () => page.locator('#word').evaluate((word) => word.getBoundingClientRect().top);
    const before = await top();
    await page.locator('[data-gap="3"]').click();
    await expect(page.locator('#speech')).toContainText('FIGLHT');
    expect(Math.abs((await top()) - before), `${width} by ${height}`).toBeLessThan(2);
  }
});
