import { expect, test, type Page } from '@playwright/test';
import { GENTS } from '../src/gents';
import { blank, write } from '../src/share';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
/** Presses in the first moment after a change are taken for part of the one before. */
const settle = (page: Page) => page.waitForTimeout(500);
const art = (id: string) => GENTS.find((gent) => gent.id === id)!.pattern;
const kept = (page: Page): Promise<{ done?: Record<string, number>; going?: Record<string, { marks: string; help: number }> }> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('itchy-gentlemen:book') ?? '{}') as never);
/** Everybody but these has a jumper already. */
async function dress(page: Page, ...but: string[]): Promise<void> {
  await page.evaluate((done) => localStorage.setItem('itchy-gentlemen:book', JSON.stringify({ done })), Object.fromEntries(GENTS.filter(({ id }) => !but.includes(id)).map(({ id }) => [id, 0])));
  await page.reload();
}

async function middle(page: Page, x: number, y: number): Promise<[number, number]> {
  const canvas = page.locator('#board');
  const [left, top, cell] = (await canvas.getAttribute('data-squares'))!.split(' ').map(Number) as [number, number, number];
  const box = (await canvas.boundingBox())!;
  return [box.x + left + (x + 0.5) * cell, box.y + top + (y + 0.5) * cell];
}
async function drag(page: Page, from: [number, number], to: [number, number]): Promise<void> {
  await page.locator('#board').scrollIntoViewIfNeeded();
  await page.mouse.move(...(await middle(page, ...from)));
  await page.mouse.down();
  await page.mouse.move(...(await middle(page, ...to)), { steps: 3 });
  await page.mouse.up();
}

/** All of a picture, a run at a time. */
async function knitAll(page: Page, id: string): Promise<void> {
  const { wide, rows, stitches } = art(id);
  for (const kind of [1, 2] as const) {
    await page.locator(`[data-kind='${kind}']`).click();
    for (let y = 0; y < rows.length; y++)
      for (let x = 0; x < wide; x++) {
        if (stitches[y * wide + x] !== kind) continue;
        const from = x;
        while (x + 1 < wide && stitches[y * wide + x + 1] === kind) x++;
        await drag(page, [from, y], [x, y]);
      }
  }
}

test('knits the first jumper by hand', async ({ page }) => {
  await button(page, 'Start knitting').click();
  await expect(page.getByRole('heading', { name: 'Mr Albert Pudsey' })).toBeVisible();
  await expect(page.locator('#nan')).toContainText('Row 2 says 5');
  await settle(page);
  await drag(page, [0, 1], [4, 1]);
  expect((await kept(page)).going!.albert!.marks).toBe('_____11111_______________');
  await drag(page, [0, 2], [4, 2]);
  await drag(page, [1, 3], [3, 3]);
  for (const [x, y] of [[1, 0], [3, 0], [2, 4]] as const) await drag(page, [x, y], [x, y]);
  const done = page.getByRole('dialog');
  await expect(done).toContainText('It’s a heart!');
  await expect(done).toContainText('All your own work');
  expect(await kept(page)).toMatchObject({ done: { albert: 0 }, going: {} });
  await settle(page);
  await button(page, 'Next: Mr Percy Thwaite').click();
  await expect(page.getByRole('heading', { name: 'Mr Percy Thwaite' })).toBeVisible();
});

test('takes stitches out, undoes a drag and remembers the rest', async ({ page }) => {
  await button(page, /Sunny Adeyemi/).click();
  await settle(page);
  const marks = async () => (await kept(page)).going?.sunny?.marks.slice(63, 72);
  await drag(page, [0, 7], [8, 7]);
  await drag(page, [2, 7], [3, 7]);
  expect(await marks()).toBe('11__11111');
  await button(page, 'Undo').click();
  expect(await marks()).toBe('111111111');
  await button(page, 'Plain').click();
  await drag(page, [0, 0], [3, 0]);
  await page.reload();
  await expect(button(page, /Sunny Adeyemi/)).toContainText('On the needles');
  await button(page, /Sunny Adeyemi/).click();
  expect((await kept(page)).going!.sunny!.marks.slice(0, 9)).toBe('0000_____');
});

test('can be knitted from the keyboard', async ({ page }) => {
  await button(page, /Albert Pudsey/).click();
  await page.locator('#board').focus();
  const { stitches } = art('albert');
  // Along one row and back along the next.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  for (let y = 0; y < 5; y++) {
    for (let i = 0; i < 5; i++) {
      const x = y % 2 ? 4 - i : i;
      await page.keyboard.press(stitches[y * 5 + x] ? 'Space' : 'x');
      if (i < 4) await page.keyboard.press(y % 2 ? 'ArrowLeft' : 'ArrowRight');
    }
    if (y === 0) await expect(page.locator('#reader')).toContainText('Row 1, column 5: plain. Row says 1, 1. Column says 2.');
    if (y < 4) await page.keyboard.press('ArrowDown');
  }
  await expect(page.getByRole('dialog')).toContainText('It’s a heart!');
  await settle(page);
  await page.keyboard.press('Escape');
  await expect(button(page, /Albert Pudsey/)).toBeFocused();
});

test('Nan finds mistakes, says why, and only then does it', async ({ page }) => {
  await button(page, /Percy Thwaite/).click();
  await settle(page);
  await drag(page, [7, 0], [7, 0]);
  await button(page, 'Ask Nan').click();
  await expect(page.locator('#nan')).toContainText('dropped a stitch');
  await button(page, 'Ask Nan').click();
  await expect(page.locator('#nan')).toContainText(/(Row|Column) \d+ says/);
  // Holding it down is asking once.
  await settle(page);
  await button(page, 'Let Nan do it').focus();
  await page.keyboard.down('Enter');
  for (let i = 0; i < 12; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(page.locator('#nan')).toContainText('What does that tell you?');
  expect((await kept(page)).going!.percy!.help).toBe(2);
});

test('the last gentleman owns up, and then they sing', async ({ page }) => {
  await expect(button(page, /M\. Oth/)).toBeDisabled();
  await dress(page, 'moth');
  await button(page, 'Knit for Mr M. Oth').click();
  await expect(page.locator('#speech')).toContainText('It was me');
  await settle(page);
  const done = page.getByRole('dialog');
  await knitAll(page, 'moth');
  await expect(done).toContainText('It’s a light bulb!');
  await settle(page);
  await button(page, 'Now have them sing').click();
  await expect(page.locator('#lyric')).toContainText('God rest ye itchy gentlemen');
  await expect(page.locator('.singer.open')).toHaveCount(12);
  await button(page, 'Hush').click();
  await expect(page.locator('.singer.open')).toHaveCount(0);
  await settle(page);
  await button(page, 'Knit for a cousin').click();
  await expect(page.getByRole('heading', { name: /^Cousin / })).toBeVisible();
});

test('a made up pattern goes in a link and comes out again', async ({ page }) => {
  await button(page, /Make one up/).click();
  await settle(page);
  await button(page, 'Get a link to send').click();
  await expect(page.locator('#nan')).toContainText('nothing on it yet');
  // The page may have to scroll to show what she said.
  await settle(page);
  // Two squares corner to corner could be either way about.
  await drag(page, [2, 2], [2, 2]);
  await drag(page, [3, 3], [3, 3]);
  await button(page, 'Get a link to send').click();
  await expect(page.locator('#nan')).toContainText('pinned the 4 squares');
  await settle(page);
  await drag(page, [3, 2], [3, 2]);
  await page.getByLabel('Who’s it for?').fill('Great-Uncle Bob');
  await button(page, 'Get a link to send').click();
  const link = await page.getByLabel('The link').inputValue();
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'Great-Uncle Bob' })).toBeVisible();
  await settle(page);
  await drag(page, [2, 2], [3, 2]);
  await drag(page, [3, 3], [3, 3]);
  await expect(page.getByRole('dialog')).toContainText('just what was wanted');
});

test('trying a smaller size loses nothing', async ({ page }) => {
  await button(page, /Make one up/).click();
  await settle(page);
  await drag(page, [0, 4], [9, 4]);
  const draft = () => page.evaluate(() => localStorage.getItem('itchy-gentlemen:draft')!.split('.').slice(0, 4).join('.'));
  const before = await draft();
  await page.getByLabel('8', { exact: true }).check();
  await page.getByLabel('Who’s it for?').fill('Nan');
  expect(await draft()).not.toBe(before);
  await page.getByLabel('10', { exact: true }).check();
  expect(await draft()).toBe(before);
});

test('a tangled link, or one that needs a guess, is turned away kindly', async ({ page }) => {
  const guess = write({ ...blank(8), stitches: Array.from({ length: 64 }, (_, i) => (i === 0 || i === 9 ? 1 : 0)) });
  for (const letter of ['nonsense', guess]) {
    await page.goto('about:blank');
    await page.goto(`./#p=${letter}`);
    await expect(page.locator('#pitch')).toContainText('in a tangle');
  }
});

test('fits the screen, with the tools in reach', async ({ page }) => {
  await dress(page, 'smith');
  for (const [width, height] of [[1280, 800], [375, 667], [320, 568], [568, 320]] as const) {
    await page.setViewportSize({ width, height });
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await button(page, 'Knit for Mr Nick Smith').click();
    for (const what of [page.locator('#board'), button(page, 'Ask Nan'), button(page, 'Undo'), button(page, 'Plain')]) await expect(what).toBeInViewport({ ratio: 0.99 });
    expect(Number((await page.locator('#board').getAttribute('data-squares'))!.split(' ')[2])).toBeGreaterThanOrEqual(15);
  }
});
