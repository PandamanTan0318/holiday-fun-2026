import { expect, test, type Page } from '@playwright/test';
import { born, type Life } from '../src/life';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

/** Carries on with a year that’s got this far. */
async function carryOn(page: Page, some: Partial<Life>): Promise<void> {
  const life = { ...born(2027, 7), tum: 60, pep: 60, fun: 60, toNaughty: 99, toMonday: 99, ...some };
  await page.evaluate((text) => localStorage.setItem('grow-up-so-fast:now', text), JSON.stringify(life));
  await page.reload();
  await page.locator('#begin').click();
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('arrives in January, and eats the news', async ({ page }) => {
  await page.getByRole('button', { name: 'Pull the tab' }).click();
  await expect(page.locator('#today')).toContainText('January');
  await button(page, 'Feed').click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Proper news. It’s good for it' }).click();
  await expect(page.locator('#news li')).toHaveCount(2, { timeout: 6000 });
  await button(page, 'Feed').click();
  await expect(page.locator('#call')).toHaveText('It’s full up.');
});

test('can be looked after from the keyboard, and is still there tomorrow', async ({ page }) => {
  await carryOn(page, { day: 100, next: 4, mondays: 2, pep: 40 });
  await page.keyboard.press('s');
  await expect(page.locator('#news li')).toHaveCount(2, { timeout: 6000 });
  await page.keyboard.press('t');
  await page.waitForTimeout(350);
  await page.keyboard.press('3');
  await expect(page.locator('#ask')).toBeHidden();
  await page.waitForTimeout(400);
  await page.keyboard.press('l');
  await expect(page.locator('#screen')).toHaveAccessibleName(/asleep/);
  await page.reload();
  await expect(page.locator('#begin')).toHaveText('Carry on, it’s April');
  await page.locator('#begin').click();
  await expect(page.locator('#screen')).toHaveAccessibleName(/April, asleep/);
});

test('skips, on any button', async ({ page }) => {
  await carryOn(page, { day: 100, next: 4 });
  await button(page, 'Play').click();
  await page.waitForTimeout(300);
  await button(page, 'A').click();
  await expect(page.locator('#question')).toContainText('rope');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  // The rope catches it sooner or later.
  await expect(page.locator('#ask')).toBeHidden({ timeout: 15_000 });
  await expect(page.locator('#news li')).toHaveCount(2);
});

test('asks something once a month', async ({ page }) => {
  await carryOn(page, { day: 38, next: 1, asking: true });
  await expect(page.locator('#options button:visible')).toHaveCount(3);
  await page.waitForTimeout(700);
  await button(page, 'C').click();
  await expect(page.locator('#ask')).toBeHidden();
  await expect(page.locator('#news li')).toHaveCount(2);
});

test('goes, and gets a review', async ({ page }) => {
  await carryOn(page, { day: 362, next: 11, asking: true, job: 'kind', seconds: 400, content: 18_000 });
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: '“You went so fast”' }).click();
  await expect(page.locator('#question')).toContainText('your face in January');
  // Shut in the middle, it still has its review.
  await page.reload();
  await page.getByRole('button', { name: 'Read the review of 2027' }).click();
  const review = page.getByRole('dialog', { name: 'The Good Year' });
  await expect(review).toBeVisible();
  await review.getByRole('button', { name: 'Years gone by' }).click();
  await expect(page.locator('#shelf-sum')).toContainText('one year');
  await page.getByRole('button', { name: 'Close' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: '2028’s crying' }).click();
  await expect(page.locator('#today')).toContainText('January 2028');
});

test('counts down to midnight', async ({ page }) => {
  await carryOn(page, { day: 362, next: 11, asking: true, job: 'wild', flights: 2 });
  await page.waitForTimeout(700);
  await page.keyboard.press('1');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Straight to midnight' }).click();
  await expect(page.locator('#question')).toContainText('noise on the doorstep');
  await expect(page.getByRole('dialog', { name: 'The Year Nobody Talks About' })).toBeVisible({ timeout: 12_000 });
});

test('fits on small screens', async ({ page }) => {
  for (const size of [{ width: 568, height: 320 }, { width: 360, height: 640 }]) {
    await page.setViewportSize(size);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.locator('#begin')).toBeInViewport({ ratio: 1 });
    await page.locator('#begin').click();
    for (const name of ['Feed', 'Play', 'Talk', 'Sweep', 'Lights', 'Dose', 'A', 'B', 'C']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    await button(page, 'Feed').click();
    for (const choice of await page.locator('#options button').all()) await expect(choice).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
  }
});
