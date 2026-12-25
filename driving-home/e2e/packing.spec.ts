import { expect, test, type Page } from '@playwright/test';
import { covers } from '../src/boot';
import { JOBS } from '../src/street';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

async function visit(page: Page, jobs: (number | null)[] = []): Promise<void> {
  await page.addInitScript((kept) => {
    if (kept && !localStorage.getItem('driving-home:done')) localStorage.setItem('driving-home:done', kept);
  }, jobs.length ? JSON.stringify({ jobs, day: 0, strangers: 0 }) : null);
  await page.goto('./');
}
const kept = (page: Page): Promise<{ jobs: (number | null)[]; strangers: number } | null> => page.evaluate(() => JSON.parse(localStorage.getItem('driving-home:done') ?? 'null') as never);
const thing = (page: Page, id: string) => page.locator(`[data-thing="${id}"]`);
/** The middle of a square of the boot on the screen. */
async function square(page: Page, x: number, y: number): Promise<[number, number]> {
  return page.evaluate(([sx, sy]) => {
    const svg = document.querySelector<SVGSVGElement>('#body')!;
    const at = new DOMPoint((sx! + 0.5) * 40, (sy! + 0.5) * 40).matrixTransform(svg.getScreenCTM()!);
    return [at.x, at.y] as [number, number];
  }, [x, y]);
}
/** Drags something by its first square, so that square ends up at `x`, `y` in the boot. */
async function drag(page: Page, id: string, x: number, y: number): Promise<void> {
  await page.waitForTimeout(260);
  const from = (await thing(page, id).locator('.plate rect').first().boundingBox())!;
  const [toX, toY] = await square(page, x, y);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(toX, toY, { steps: 6 });
  await page.mouse.up();
}

test('Mrs Okafor’s boot is packed by hand, and there’s a letter', async ({ page }) => {
  await visit(page);
  await page.getByRole('button', { name: 'Start with No. 1' }).click();
  await expect(page.locator('#ask')).toBeFocused();
  await page.locator('#shut').click({ force: true });
  await expect(page.locator('#says')).toHaveText('There are still 3 things on the pavement.');
  for (const each of JOBS[0]!.answer) {
    await thing(page, each.id).locator('.plate rect').first().click();
    while ((await thing(page, each.id).getAttribute('data-turn')) !== String(each.turn)) await page.locator('#turn').click();
    // The first square drawn is the first square of its shape before it was turned, wherever that's got to.
    const cells = covers(each);
    const [x, y] = each.turn === 2 ? cells.at(-1)! : cells[0]!;
    await drag(page, each.id, x, y);
    await expect(thing(page, each.id)).toHaveAttribute('aria-label', /in the boot/);
  }
  await expect(page.locator('#says')).toHaveText('That’s everything. Shut the boot.');
  await page.locator('#shut').click();
  await expect(page.getByRole('heading', { name: 'Slough, 9 miles' })).toBeFocused({ timeout: 8000 });
  await expect(page.locator('#marks')).toHaveText('Nobody upsetAll your own work');
  expect((await kept(page))!.jobs[0]).toBe(3);
  await page.getByRole('button', { name: 'Next, No. 2' }).click();
  await expect(page.locator('#whose')).toHaveText('No. 2: The Pattersons');
});

test('things fall, and the trifle says so when something’s on it', async ({ page }) => {
  await visit(page, [3, null]);
  await page.locator('[data-door="1"]').click();
  await drag(page, 'trifle', 0, 0);
  await expect(thing(page, 'trifle')).toHaveAttribute('aria-label', /in the boot/);
  await page.waitForTimeout(300);
  const box = (await thing(page, 'trifle').boundingBox())!;
  const [, floor] = await square(page, 0, 2);
  expect(Math.abs(box.y + box.height / 2 - floor)).toBeLessThan(4);
  await drag(page, 'holdall', 0, 1);
  await expect(page.locator('#says')).toHaveText('The trifle has the holdall on top.');
  await expect(thing(page, 'trifle')).toHaveClass(/upset/);
  // Out it comes again.
  const { x, y } = (await page.locator('#left').boundingBox())!;
  const bag = (await thing(page, 'holdall').boundingBox())!;
  await page.mouse.move(bag.x + bag.width / 2, bag.y + bag.height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 60, { steps: 5 });
  await page.mouse.up();
  await expect(thing(page, 'trifle')).not.toHaveClass(/upset/);
  await expect(page.locator('#left')).toHaveText('Still on the pavement: 4');
});

test('it can be done with the keyboard', async ({ page }) => {
  await visit(page);
  await page.locator('#go').click();
  const bag = thing(page, 'holdall');
  await bag.focus();
  await page.keyboard.press('Enter');
  await expect(bag).toHaveAttribute('aria-label', /in your hands/);
  for (let i = 0; i < 4 && !/It fits/.test((await page.locator('#says').textContent())!); i++) await page.keyboard.press('ArrowDown');
  await expect(page.locator('#says')).toHaveText(/It fits\.$/);
  await page.keyboard.press('Enter');
  await expect(bag).toHaveAttribute('aria-label', /in the boot/);
  await page.keyboard.press('Enter');
  await page.keyboard.press('r');
  await page.keyboard.press('Escape');
  await expect(bag).toHaveAttribute('aria-label', /on the pavement/);
});

test('a hand gets everybody away, even Nicholas', async ({ page }) => {
  await visit(page, [3, 3, 3, 3, 3, 3, 3, 3, null]);
  await page.getByRole('button', { name: 'Next, No. 24' }).click();
  await page.waitForTimeout(450);
  // Something in the wrong place, for it to move.
  await drag(page, 'pie', 5, 2);
  for (let i = 0; i < JOBS[8]!.things.length; i++) {
    if ((await page.locator('#left').textContent()) === 'Nothing left on the pavement') break;
    await page.locator('#hand').click();
  }
  await expect(page.locator('.thing.upset')).toHaveCount(0);
  await page.locator('#shut').click();
  await expect(page.getByRole('heading', { name: 'Everywhere, 74,000,000 miles' })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('#marks')).toHaveText('Nobody upsetYou had a hand');
  await page.locator('#next').click();
  await expect(page.locator('#go')).toHaveText('Start again at No. 1');
});

test('popping out to the close leaves the boot as it was', async ({ page }) => {
  await visit(page);
  await page.locator('#go').click();
  await page.waitForTimeout(450);
  await page.locator('#hand').click();
  await page.locator('#street').click();
  await page.locator('#go').click();
  await expect(page.locator('#left')).toHaveText('Still on the pavement: 2');
});

test('a stranger’s boot can be packed too', async ({ page }) => {
  await visit(page);
  await page.locator('#stranger').click();
  await page.waitForTimeout(450);
  for (let i = 0; i < 12 && (await page.locator('#left').textContent()) !== 'Nothing left on the pavement'; i++) await page.locator('#hand').click();
  await page.locator('#shut').click();
  await expect(page.locator('#marks')).toContainText('Nobody upset', { timeout: 8000 });
  expect((await kept(page))!.strangers).toBe(1);
});

test('everything’s on the screen, however small it is', async ({ page }) => {
  await visit(page, [3, 3, 3, 3, 3, 3, 3, 3, null]);
  for (const [width, height] of [[320, 568], [568, 320], [768, 1024], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    for (const door of [7, 8]) {
      await page.goto('./');
      await page.locator(`[data-door="${door}"]`).click();
      await page.waitForTimeout(300);
      const off = await page.evaluate(() => {
        const board = document.querySelector('#board')!.getBoundingClientRect();
        const all = [...document.querySelectorAll('.thing')].filter((each) => {
          const { left, right, top, bottom } = each.getBoundingClientRect();
          return left < board.left || right > board.right || top < board.top || bottom > board.bottom;
        });
        return [...all.map((each) => (each as HTMLElement).dataset.thing), ...(document.querySelector('#shut')!.getBoundingClientRect().right > innerWidth ? ['shut'] : [])];
      });
      expect(off, `${width}x${height}, ${door}`).toEqual([]);
    }
  }
});

test('nothing moves between choosing something and turning it', async ({ page }) => {
  await visit(page, [3, 3, 3, 3, 3, 3, 3, 3, null]);
  for (const [width, height] of [[390, 780], [568, 320], [768, 1024], [1000, 800]] as const) {
    await page.setViewportSize({ width, height });
    for (const [door, id] of [[7, 'baby'], [1, 'trifle'], [3, 'dog']] as const) {
      await page.goto('./');
      await page.locator(`[data-door="${door}"]`).click();
      await page.waitForTimeout(300);
      const where = () => page.locator('.thing').evaluateAll((all) => all.map((each) => (each as HTMLElement).style.transform).join());
      // On a slow machine the font turns up late, and everything shuffles over for it.
      await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))));
      const before = await where();
      await thing(page, id).locator('.plate rect').first().click();
      await expect(thing(page, id)).toHaveClass(/chosen/);
      expect(await where(), `${id}, ${width}x${height}`).toBe(before);
    }
  }
});
