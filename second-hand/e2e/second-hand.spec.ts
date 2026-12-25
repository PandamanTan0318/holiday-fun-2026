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

const SAVED_AS = 'second-hand:clock';
async function open(page: Page, book?: object): Promise<void> {
  if (book) await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
  }, [SAVED_AS, JSON.stringify(book)]);
  await page.goto('./');
}
const verdict = (page: Page) => page.locator('#verdict');

test('a whole countdown, sitting still, leaves the old year in', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Once is enough');
  test.slow();
  await page.clock.install();
  await open(page);
  await page.getByRole('button', { name: 'Bring in 1926' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'run');
  for (let i = 0; i < 40 && !(await verdict(page).isVisible()); i++) await page.clock.runFor(3000);
  await expect(verdict(page)).toHaveText('It’s still 1925.');
  await expect(page.locator('#report li')).toHaveCount(10);
  await page.clock.runFor(1000);
  await page.getByRole('button', { name: 'Back to the clock' }).click();
  await expect(page.getByRole('button', { name: /^1953/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Practise' })).toBeVisible();
});

test('remembers the parties, and opens the next', async ({ page }) => {
  await open(page, { best: [6, 10], late: 0, met: ['cork'], slow: true });
  await expect(page.getByRole('button', { name: 'Bring in 1967' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^1953/ })).toContainText('10 of 10');
  await expect(page.getByRole('button', { name: /^1979/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /After hours/ })).toBeHidden();
  await expect(page.getByLabel('Longer seconds')).toBeChecked();
});

test('not pressing the button is how it’s done', async ({ page }) => {
  await open(page, { met: ['button'] });
  await page.getByRole('button', { name: 'Practise' }).click();
  await page.getByRole('button', { name: /Don’t/ }).click();
  await expect(verdict(page)).toHaveText('That’s the way', { timeout: 15_000 });
});

test('pressing it is not, from the keyboard', async ({ page }) => {
  await open(page, { met: ['button'] });
  await page.getByRole('button', { name: 'Practise' }).click();
  await page.getByRole('button', { name: /Don’t/ }).click();
  await page.waitForTimeout(2300);
  await page.keyboard.press('Space');
  for (let i = 0; i < 10 && !(await verdict(page).isVisible()); i++) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(200);
  }
  await expect(verdict(page)).toHaveText('Not quite');
});

test('shows how it’s done', async ({ page }) => {
  await open(page, { met: ['cake'] });
  await page.getByRole('button', { name: 'Practise' }).click();
  await page.getByRole('button', { name: /Exactly half/ }).click();
  await expect(verdict(page)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Show me how' }).click();
  await expect(verdict(page)).toBeHidden();
  await expect(verdict(page)).toHaveText('Like that', { timeout: 15_000 });
});

test('the clock can be stopped, carried on and given up on', async ({ page }) => {
  await open(page);
  await page.locator('#begin').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Time’s stopped' })).toBeVisible();
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.locator('#stopped')).toBeHidden();
  await page.getByRole('button', { name: 'Stop the clock' }).click();
  await page.getByRole('button', { name: /Give up/ }).click();
  await expect(page.getByRole('heading', { name: 'The Second Hand' })).toBeVisible();
});

test('a tap outside a dialog closes it and nothing else', async ({ page, hasTouch }) => {
  await open(page);
  await page.locator('#begin').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#stopped')).toBeVisible();
  // Right over the way home.
  await (hasTouch ? page.touchscreen.tap(33, 33) : page.mouse.click(33, 33));
  await expect(page.locator('#stopped')).toBeHidden();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/second-hand\/$/);
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'run');
});

test('Escape leaves a result', async ({ page }) => {
  await open(page, { met: ['button'] });
  await page.getByRole('button', { name: 'Practise' }).click();
  await page.getByRole('button', { name: /Don’t/ }).click();
  await expect(verdict(page)).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape');
  await expect(page.locator('#begin')).toBeFocused();
});

test('the way in is in sight on every screen', async ({ page }) => {
  await open(page, { best: [7, 8, 9, 9, 9, 9], late: 20, met: ['cork'] });
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    await expect(page.locator('#begin')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `at ${size.width}`).toBe(false);
  }
});

test('works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.goto('./');
  await page.locator('#begin').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'run');
});
