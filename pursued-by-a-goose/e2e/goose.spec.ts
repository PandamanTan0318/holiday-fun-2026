import { expect, test, type Page } from '@playwright/test';
import type { Id } from '../src/cast';
import { PLAYS } from '../src/plays';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  await page.goto('./');
});

test.afterEach(() => expect(problems).toEqual([]));

const bill = (page: Page, title: string | RegExp) => page.getByRole('button', { name: title });
const puppet = (page: Page, id: Id) => page.locator(`[data-puppet=${id}]`);
const saved = (page: Page) => page.evaluate(() => localStorage.getItem('pursued-by-a-goose:roses'));
const [dinner] = PLAYS;

/** Where a place on the stage is on the screen. See VIEW in house.ts. */
async function at(page: Page, x: number, y: number): Promise<[number, number]> {
  const box = (await page.locator('#stage').boundingBox())!;
  const unit = box.width / 916;
  return [box.x + (x + 58) * unit, box.y + (y + 66) * unit];
}
async function drag(page: Page, from: readonly [number, number], to: readonly [number, number]): Promise<void> {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 10 });
  await page.waitForTimeout(300);
  await page.mouse.up();
}
async function middleOf(page: Page, selector: string): Promise<[number, number]> {
  const box = (await page.locator(selector).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2];
}

test('puts on a play, goose and all, and watches it back', async ({ page }) => {
  test.setTimeout(150_000);
  await bill(page, /Came to Dinner/).click();
  const line = (number: number) => expect(page.locator('#direction')).toHaveText(dinner!.lines[number]!.stage, { timeout: 20_000 });
  await line(0);
  await puppet(page, 'granny').click();
  await expect(puppet(page, 'granny')).toHaveAttribute('aria-label', 'Granny, on the stage');
  await line(1);
  await page.getByRole('button', { name: 'Ring the bell' }).click();
  await line(2);
  await drag(page, await middleOf(page, '[data-puppet=snowman]'), await at(page, 480, 325));
  await line(3);
  // Taken by the body, and not moved, so it is a tap.
  await page.mouse.click(...(await at(page, 480, 325)));
  await line(4);
  await drag(page, await middleOf(page, '[data-puppet=pudding]'), await at(page, 440, 380));
  await line(5);
  await expect(puppet(page, 'pudding')).toHaveAttribute('data-on', 'false');
  await drag(page, await at(page, 480, 325), await at(page, 670, 325));
  await line(6);
  await page.getByRole('button', { name: 'Blue lamp' }).click();
  await expect(page.getByRole('button', { name: 'Blue lamp' })).toHaveAttribute('aria-pressed', 'true');
  await line(7);
  const [x, y] = await at(page, 670, 325);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 0; i < 9; i++) {
    await page.mouse.move(x - (i % 2 ? 0 : 60), y, { steps: 3 });
    await page.waitForTimeout(90);
  }
  await page.mouse.up();
  await line(8);
  // The goose sees to the rest by itself.
  await expect(page.locator('#say')).toHaveText('The End', { timeout: 40_000 });
  await expect(page.locator('#paper')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#tally')).toContainText('of 10 roses thrown');
  expect(JSON.parse((await saved(page))!)).toHaveProperty('dinner');

  await page.getByRole('button', { name: 'Watch it from the stalls' }).click();
  await expect(page.locator('#say')).toContainText('One Christmas Eve', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Leave the stalls' }).click();
  await page.getByRole('button', { name: 'Next: The Star Who Slipped' }).click();
  await expect(page.locator('#say')).toHaveText('The Star Who Slipped');
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'Enter, Pursued by a Goose' })).toContainText('1 of 5 plays put on');
});

test('works from the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  await bill(page, /Came to Dinner/).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#direction')).toHaveText('Bring Granny on.', { timeout: 10_000 });
  await puppet(page, 'granny').focus();
  await page.keyboard.press('Enter');
  await expect(puppet(page, 'granny')).toHaveAttribute('data-on', 'true');
  // Walked all the way off again.
  await page.waitForTimeout(1500);
  await page.keyboard.down('ArrowLeft');
  await expect(puppet(page, 'granny')).toHaveAttribute('data-on', 'false', { timeout: 10_000 });
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(bill(page, /Came to Dinner/)).toBeFocused();
});

test('keeps the last play for those who have put on the others', async ({ page }) => {
  await expect(bill(page, /^The Goose/)).toBeDisabled();
  await page.evaluate(() => localStorage.setItem('pursued-by-a-goose:roses', '{"dinner":4,"star":10,"nutcracker":3,"roof":3}'));
  await page.reload();
  await expect(bill(page, /The Star Who Slipped/)).toContainText('All 10 roses');
  await bill(page, /^The Goose/).click();
  await expect(page.locator('#direction')).toHaveText('Bring on the Goose.', { timeout: 10_000 });
});

test('has an empty stage for everybody', async ({ page }) => {
  await bill(page, /The Empty Stage/).click();
  await expect(page.locator('#cast button')).toHaveCount(14);
  const picture = () => page.locator('#stage').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/jpeg', 0.3));
  await page.waitForTimeout(2500);
  const before = await picture();
  await page.getByRole('button', { name: 'Change the scenery' }).click();
  await expect.poll(async () => (await picture()) !== before).toBe(true);
  await puppet(page, 'goose').click();
  await expect(puppet(page, 'goose')).toHaveAttribute('data-on', 'true');
  await page.getByRole('button', { name: 'Back to the foyer' }).click();
  await expect(page.getByRole('heading', { name: 'Enter, Pursued by a Goose' })).toBeVisible();
});

test('keeps every control in reach on small screens', async ({ page }) => {
  for (const title of [/The Nutcracker/, /The Empty Stage/]) {
    await bill(page, title).click();
    await page.waitForTimeout(2300);
    for (const [width, height] of [[320, 568], [568, 320], [844, 390], [412, 732], [768, 1024], [900, 500], [820, 1180], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const wrong = await page.evaluate(() => {
        const out = [...document.querySelectorAll<HTMLElement>('#corner > *, #bench button:not([hidden]), #stage')].filter((control) => {
          const box = control.getBoundingClientRect();
          return box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1 || !control.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
        }).map((control) => control.id || control.getAttribute('aria-label') || control.textContent);
        const book = document.querySelector('#book')!;
        // The longest there is, where there are lines at all.
        const say = document.querySelector('#say')!;
        if (!say.classList.contains('title')) say.innerHTML = '<span>Then more of them came, and I ran up to greet them.</span><span>I can’t think what gave them the thought that I’d eat them.</span>';
        document.querySelector('#direction')!.textContent = 'Tap the Snowman, so that he tips his hat, and off again.';
        dispatchEvent(new Event('resize'));
        if (book.scrollHeight > book.clientHeight + 1) out.push(`book ${book.scrollHeight} in ${book.clientHeight}`);
        if (document.documentElement.scrollWidth > innerWidth) out.push('wide');
        return out;
      });
      expect(wrong, `${title} at ${width} by ${height}`).toEqual([]);
    }
    await page.keyboard.press('Escape');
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
  await page.reload();
  await bill(page, /Came to Dinner/).click();
  await expect(page.locator('#direction')).toHaveText('Bring Granny on.', { timeout: 10_000 });
});
