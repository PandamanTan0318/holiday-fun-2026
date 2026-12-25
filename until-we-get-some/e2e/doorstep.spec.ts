import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

async function visit(page: Page, nights: number[] = [], most = 0): Promise<void> {
  await page.addInitScript((kept) => {
    if (!localStorage.getItem('until-we-get-some:nights')) localStorage.setItem('until-we-get-some:nights', kept);
  }, JSON.stringify({ nights, most }));
  await page.goto('./');
}
const kept = (page: Page): Promise<{ nights: number[] }> => page.evaluate(() => JSON.parse(localStorage.getItem('until-we-get-some:nights')!) as never);
/** Lets go of the next thing, once there is one, at `far` across the bowl. */
async function drop(page: Page, far: number): Promise<void> {
  const bowl = (await page.locator('#bowl').boundingBox())!;
  await page.waitForTimeout(450);
  await page.mouse.click(bowl.x + bowl.width * far, bowl.y + bowl.height * 0.5);
}

test('the first night’s singers are fed, and go', async ({ page }) => {
  test.slow();
  await visit(page);
  await page.locator('#go').click();
  await expect(page.locator('#step button')).toHaveCount(2);
  await page.waitForTimeout(350);
  const card = page.locator('#card');
  for (let i = 0; i < 70 && !(await card.isVisible()); i++) {
    const ready = page.locator('#step .has');
    if (await ready.count()) await ready.first().click({ force: true, timeout: 1000 }).catch(() => undefined);
    else if (!(await page.locator('#play').evaluate((each) => (each as HTMLElement).inert))) await drop(page, 0.36 + (i % 3) * 0.14);
  }
  await expect(page.locator('#how')).toHaveText('They’ve gone!', { timeout: 10_000 });
  await expect(page.locator('#marks li')).toHaveCount(3);
  expect((await kept(page)).nights[0]! & 1).toBe(1);
  await page.waitForTimeout(400);
  await page.locator('#next').click();
  await expect(page.locator('#says')).toContainText('Pip changes his mind');
});

test('it can be done with the keys, and the verse goes along with it', async ({ page }) => {
  await visit(page);
  await page.locator('#go').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#bowl')).toBeFocused();
  await page.waitForTimeout(400);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(200);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press(' ');
  await expect(page.locator('#lyric')).toHaveText('We wish you a merry');
  await expect(page.locator('#bars .sung')).toHaveCount(1);
  await page.waitForTimeout(600);
  await page.keyboard.press(' ');
  await expect(page.locator('#lyric')).toHaveText('Christmas, we');
  await page.keyboard.press('5');
  await expect(page.locator('#says')).toContainText('There isn’t a walnut in the bowl yet. Two cherries would do it.');
});

test('a stir’s a stir, and leaves the space bar for dropping', async ({ page }) => {
  await visit(page);
  await page.locator('#go').click();
  await expect(page.locator('#stir')).toHaveText('Stir: 1');
  await page.locator('#stir').click();
  await expect(page.locator('#stir')).toBeDisabled();
  await expect(page.locator('#bowl')).toBeFocused();
});

test('the nights that don’t end are for after Christmas Eve', async ({ page }) => {
  await visit(page, [1, 1, 1, 1, 1, 0]);
  await expect(page.locator('#every')).toBeDisabled();
  await page.evaluate(() => localStorage.setItem('until-we-get-some:nights', '{"nights":[0,0,0,0,0,7],"most":9}'));
  await page.reload();
  await expect(page.locator('#every')).toHaveText('Every night after: 9 fed');
  await page.locator('#every').click();
  await expect(page.locator('#tocome')).toHaveText('0 fed');
  await page.locator('#calendar').click();
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#go')).toBeFocused();
});

test('it all fits, whatever it’s on', async ({ page }) => {
  await visit(page);
  await page.locator('#nights button').nth(5).click();
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [1024, 768], [1600, 900]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('#step button')).toHaveCount(3);
    const outside = () => page.locator('#song, #stir, #floor, #step button, header a, header button').evaluateAll((all) => (all as Element[]).map((each) => {
      const { left, top, right, bottom } = each.getBoundingClientRect();
      return left >= 0 && top >= 0 && right <= innerWidth + 0.5 && bottom <= innerHeight + 0.5 ? '' : each.id || each.className || each.tagName;
    }).filter(Boolean));
    await expect.poll(outside, `${width}x${height}`).toEqual([]);
    const words = await page.locator('#floor').evaluate((floor) => {
      floor.textContent = 'The dog’s had 2 of 3';
      const all = document.createRange();
      all.selectNodeContents(floor);
      return innerHeight - all.getBoundingClientRect().bottom;
    });
    expect(words, `what the dog’s had, on ${width}x${height}`).toBeGreaterThanOrEqual(0);
  }
});

test('there’s a way back to the home page', async ({ page }) => {
  await visit(page);
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toBeInViewport();
});
