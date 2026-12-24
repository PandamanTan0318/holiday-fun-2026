import { expect, test, type Page } from '@playwright/test';
import { SHIFTS } from '../src/people';
import { faults } from '../src/rules';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(errors).toEqual([]));

/** With some days already done. */
async function visit(page: Page, done = 0): Promise<void> {
  const best = Object.fromEntries(Array.from({ length: done }, (_, i) => [i, 1]));
  await page.addInitScript((file) => {
    if (!localStorage.getItem('ministry-of-resolutions:file')) localStorage.setItem('ministry-of-resolutions:file', file);
  }, JSON.stringify({ best }));
  await page.goto('./');
}
async function start(page: Page, day: number): Promise<void> {
  await page.locator('.leaf').nth(day).click();
  await page.getByRole('button', { name: 'Open the window' }).click();
  await expect(page.locator('#form')).toBeFocused();
}
// With Enter, which nobody can press twice by accident. Clicks wait a moment.
async function refuse(page: Page, rule: number): Promise<void> {
  if (!(await page.locator('#rules').isVisible())) await page.locator('#refuse').press('Enter');
  await page.locator(`.rule[data-rule="${rule}"]`).click();
  await page.locator('#refuse').press('Enter');
}
const next = (page: Page) => page.locator('#next');

test('grants, refuses, and gets a pink slip for a mistake', async ({ page }) => {
  await visit(page);
  await start(page, 0);
  await expect(page.locator('#form')).toContainText('Doreen Platt');
  await page.locator('#grant').press('Enter');
  await expect(page.locator('#form .mark')).toContainText('Granted');
  await expect(page.locator('.pink')).toHaveCount(0);
  await next(page).press('Enter');
  await expect(page.locator('#form')).toContainText('Norman Pugh');
  await refuse(page, 1);
  await expect(page.locator('.pink')).toContainText('not under regulation 1. Regulation 2: Nobody had signed it');
  await next(page).press('Enter');
  await expect(page.locator('#queue')).toHaveText('3 of 7');
});

test('every day can be stamped without a mistake, to the very end', async ({ page }) => {
  test.slow();
  await visit(page);
  await start(page, 0);
  for (const [shift, queue] of SHIFTS.entries()) {
    for (const who of queue.slice(0, shift === 4 ? -1 : undefined)) {
      const [wrong] = faults(who, shift);
      if (wrong) await refuse(page, wrong);
      else await page.locator('#grant').press('Enter');
      await expect(page.locator('.pink'), who.id).toHaveCount(0);
      await next(page).press('Enter');
    }
    if (shift === 4) break;
    await expect(page.locator('#report-name')).toHaveText('Not one pink slip');
    await page.locator('#onward').click();
    await page.getByRole('button', { name: 'Open the window' }).click();
    await expect(page.locator('#form')).toBeFocused();
  }
  // It's still five to midnight until it's let in.
  await expect(page.locator('#speech')).toContainText('I start in five minutes');
  await refuse(page, 4);
  await next(page).press('Enter');
  await expect(page.locator('#speech')).toContainText('still five to midnight');
  await page.locator('#grant').press('Enter');
  await page.getByRole('button', { name: 'Midnight' }).press('Enter');
  await expect(page.locator('#figures')).toContainText('Stamped right9');
  await page.getByRole('button', { name: 'One more form' }).click();
  await page.locator('#own-grant').click();
  await expect(page.locator('#own-says')).toContainText('It’s blank');
  await page.locator('#own-line').fill('I will have <b>one</b> biscuit.');
  await page.locator('#own-signed').fill('The Clerk');
  await page.locator('#own-grant').click();
  await expect(page.locator('#outcomes')).toContainText('Norman Pugh sat down for an hour');
  await expect(page.locator('#outcomes')).toContainText('I will have <b>one</b> biscuit.');
  await page.getByRole('button', { name: 'Shut the drawer' }).click();
  await expect(page.locator('#mine')).toContainText('biscuit');
  await expect(page.locator('#overtime')).toBeVisible();
});

test('takes a double click for one', async ({ page }) => {
  await visit(page);
  await start(page, 0);
  await page.waitForTimeout(350);
  await page.locator('#grant').dblclick();
  await expect(next(page)).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page.locator('#queue')).toHaveText('1 of 7');
  await next(page).dblclick();
  await expect(page.locator('#queue')).toHaveText('2 of 7');
  await expect(page.locator('#grant')).toBeVisible();
});

test('lets you change your mind about the regulation', async ({ page }) => {
  await visit(page);
  await start(page, 0);
  const small = !(await page.locator('#rules').isVisible());
  for (const rule of [1, 2]) {
    if (small) await page.getByRole('button', { name: 'Rules' }).click();
    await page.locator(`.rule[data-rule="${rule}"]`).click();
  }
  await expect(page.locator('#refuse')).toContainText('under 2');
});

test('keeps your place in the queue', async ({ page }) => {
  await visit(page, 2);
  await start(page, 2);
  await page.locator('#grant').press('Enter');
  await next(page).press('Enter');
  await page.reload();
  await page.locator('.leaf.now').click();
  await expect(page.locator('#queue')).toHaveText('2 of 8');
});

test('can be worked from the keyboard', async ({ page }) => {
  await visit(page);
  await start(page, 0);
  await page.keyboard.press('g');
  await expect(next(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#form')).toBeFocused();
  await page.keyboard.press('2');
  await page.keyboard.press('r');
  await expect(page.locator('#form .mark')).toContainText('Regulation 2');
});

test('does overtime until there are three pink slips', async ({ page }) => {
  await visit(page, 5);
  await page.locator('#overtime').click();
  // Hardly anybody breaks regulation 1, so it soon goes wrong.
  for (let i = 0; i < 40 && !(await page.locator('#report').isVisible()); i++) {
    await refuse(page, 1);
    if (await page.locator('.pink').count()) await next(page).press('Enter');
    else await expect(page.locator('#grant')).toBeVisible();
  }
  await expect(page.locator('#report-text')).toContainText('Three pink slips');
});

test('fits every screen', async ({ page }) => {
  await visit(page, 4);
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    await page.goto('./');
    await start(page, 4);
    const cut = await page.locator('#wall, #desk, #form, .written, #speech, #card, #record, #stamps, header').evaluateAll((parts: Element[]) =>
      parts
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.left < -1 || box.right > innerWidth + 1 || part.scrollWidth > part.clientWidth + 1;
        })
        .map((part) => `${part.tagName}#${part.id}`),
    );
    expect(cut, `at ${size.width}`).toEqual([]);
    await expect(page.locator('#grant')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('link', { name: 'Back to the home page' })).toBeInViewport({ ratio: 1 });
  }
});

test('works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
    });
  });
  await page.goto('./');
  await start(page, 0);
  await page.locator('#grant').press('Enter');
  await next(page).press('Enter');
  await expect(page.locator('#queue')).toHaveText('2 of 7');
});
