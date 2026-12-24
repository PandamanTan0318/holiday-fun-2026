import { expect, test, type Page } from '@playwright/test';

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

const box = (page: Page) => page.locator('#stage canvas');
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const pick = (page: Page, tool: string) => page.locator(`#tools input[value=${tool}]`).check({ force: true });

async function open(page: Page, name: string): Promise<void> {
  await button(page, 'Other boxes').click();
  await button(page, new RegExp(name)).click();
  await expect(page.locator('#boxes')).toBeHidden();
}
/** Press on a cell of the box. */
async function press(page: Page, x: number, y: number, seconds = 0): Promise<void> {
  await box(page).scrollIntoViewIfNeeded();
  const { x: left, y: top, width, height } = (await box(page).boundingBox())!;
  await page.mouse.move(left + ((x + 0.5) * width) / 192, top + ((y + 0.5) * height) / 128);
  await page.mouse.down();
  await page.waitForTimeout(seconds * 1000);
  await page.mouse.up();
}
/** What is saved, once it has been. */
async function saved(page: Page): Promise<string> {
  return page.evaluate(() => {
    dispatchEvent(new Event('pagehide'));
    return localStorage.getItem('shoebox-winter:box')!;
  });
}

test('one star launches the rockets, and it is on the slip and the home page', async ({ page }) => {
  await open(page, 'New Year');
  await pick(page, 'star');
  await press(page, 134, 66);
  await expect(page.locator('#notice')).toContainText('Every bulb works');
  await expect(page.locator('#found')).toHaveText(/^[3-9] of 24$/, { timeout: 15_000 });
  await button(page, /^Found/).click();
  await expect(page.locator('#slip li')).toHaveCount(24);
  await expect(page.locator('#slip .got')).toContainText(['Every bulb works', 'Remote control', 'Happy new year']);
  await button(page, 'Back to the box').click();
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'Shoebox Winter' })).toContainText(/of 24 things found out/);
});

test('pours, pauses and keeps the box for next time', async ({ page }) => {
  await open(page, 'An empty box');
  await pick(page, 'cocoa');
  await press(page, 60, 60, 0.5);
  await pick(page, 'penguin');
  await press(page, 150, 100);
  await button(page, 'Pause').click();
  const before = await saved(page);
  expect(before).toMatch(/c/);
  expect((JSON.parse(before) as { beings: unknown[] }).beings).toHaveLength(1);
  await page.waitForTimeout(300);
  expect(await saved(page)).toBe(before);
  await page.reload();
  expect((JSON.parse(await saved(page)) as { beings: unknown[] }).beings).toHaveLength(1);
});

test('swaps boxes and brings the last one back', async ({ page }) => {
  await open(page, 'An empty box');
  await pick(page, 'penguin');
  await press(page, 150, 100);
  await open(page, 'The black run');
  expect((JSON.parse(await saved(page)) as { beings: unknown[] }).beings.length).toBeGreaterThan(3);
  await button(page, 'Other boxes').click();
  await button(page, 'Bring back the last box').click();
  expect((JSON.parse(await saved(page)) as { beings: unknown[] }).beings).toHaveLength(1);
});

test('pours from the keyboard', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  await open(page, 'An empty box');
  await pick(page, 'coal');
  await box(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.down(' ');
  await page.waitForTimeout(300);
  await page.keyboard.up(' ');
  expect(await saved(page)).toMatch(/k/);
  await page.keyboard.press('l');
  await expect(button(page, 'Lid on')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Control+l');
  await expect(button(page, 'Lid on')).toHaveAttribute('aria-pressed', 'true');
});

test('a held Enter does not press the button that opened a dialog', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'No keyboard');
  await button(page, 'Other boxes').click();
  await button(page, /An empty box/).focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(page.locator('#boxes')).toBeHidden();
});

test('gets dark under the lid', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sky = () => box(page).evaluate((canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height * 0.36, 1, 1).data[1]!);
  await expect.poll(sky).toBeGreaterThan(150);
  await button(page, 'Lid on').click();
  await expect.poll(sky).toBeLessThan(100);
});

test('fits every screen without scrolling sideways', async ({ page }) => {
  for (const [width, height] of [[320, 568], [568, 320], [844, 390], [820, 1180], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const stage = document.querySelector('#stage')!.getBoundingClientRect();
      const label = document.querySelector('#label')!.getBoundingClientRect();
      const apart = stage.right <= label.left || stage.bottom <= label.top;
      return [document.documentElement.scrollWidth - innerWidth, stage.left >= 0 && stage.right <= innerWidth && stage.width > 230, apart];
    }), `at ${width}`).toEqual([0, true, true]);
  }
});

test('opens a fresh box when the saved one is damaged, or storage is blocked', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shoebox-winter:box', '{"cells":"12?"}'));
  await page.reload();
  await expect(page.locator('#notice')).toContainText('The fire’s gone out.');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  await expect(page.locator('#notice')).toContainText('The fire’s gone out.');
});

test('sends a box by link, and keeps the visitor’s own', async ({ page, context }) => {
  await open(page, 'An empty box');
  await pick(page, 'cocoa');
  await press(page, 60, 60, 0.4);
  const mine = await saved(page);
  // Without leave to copy, the link goes into the address.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await button(page, 'Other boxes').click();
  await button(page, 'Copy a link to this box').click();
  await expect(page.locator('#posting')).toContainText('Copy the address');
  const link = page.url();
  expect(link).toContain('#box=z');

  const visitor = await context.browser()!.newPage();
  const base = link.split('#')[0]!;
  await visitor.goto(base);
  await open(visitor, 'New Year');
  const theirs = (JSON.parse(await saved(visitor)) as { cells: string }).cells.length;
  for (let i = 0; i < 2; i++) {
    // Twice, because a second box by post must not push out the visitor's own.
    await visitor.goto(`${base}?${i}#${link.split('#')[1]}`);
    await expect(visitor.locator('#notice')).toContainText('Somebody sent you a box');
    expect(await saved(visitor)).toContain('c');
    expect(new URL(visitor.url()).hash).toBe('');
  }
  expect(mine).not.toBe('');
  await button(visitor, 'Other boxes').click();
  await button(visitor, 'An empty box').click();
  await button(visitor, 'Other boxes').click();
  await button(visitor, 'Bring back your own box').click();
  expect(Math.abs((JSON.parse(await saved(visitor)) as { cells: string }).cells.length - theirs)).toBeLessThan(theirs / 2);
  await visitor.goto(`${base}?3#box=zoops`);
  await expect(visitor.locator('#notice')).toContainText('Damaged in the post');
  await visitor.close();
});

test('keeps every box of the visitor’s own when more come by link', async ({ page }) => {
  // The tools let go of a box in the letters it is saved in, so look for what only it holds.
  const has = async (letter: string) => (JSON.parse(await saved(page)) as { cells: string }).cells.includes(letter);
  const receive = async () => {
    await page.goto(`${link.split('#')[0]!}?${(turn += 1)}#${link.split('#')[1]!}`);
    await expect(page.locator('#notice')).toContainText('Somebody sent you a box');
  };
  let turn = 0;
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await open(page, 'An empty box');
  const plain = await saved(page);
  await button(page, 'Other boxes').click();
  await button(page, 'Copy a link to this box').click();
  await expect(page.locator('#posting')).toContainText('Copy the address');
  const link = page.url();
  await page.evaluate((box) => localStorage.setItem('shoebox-winter:box', box), plain);

  // The first box of their own has the New Year's rockets. The second is drawn after a link.
  await page.goto(link.split('#')[0]!);
  await open(page, 'New Year');
  const first = (JSON.parse(await saved(page)) as { beings: unknown[] }).beings.length;
  await receive();
  await pick(page, 'cocoa');
  await press(page, 60, 60, 0.4);
  const cocoa = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const cells = (JSON.parse(await saved(page)) as { cells: string }).cells;
  const only = cocoa.find((letter) => cells.includes(letter) && !(JSON.parse(plain) as { cells: string }).cells.includes(letter))!;
  await receive();
  expect(await has(only)).toBe(false);
  await button(page, 'Other boxes').click();
  await button(page, 'Bring back the last box').click();
  expect((JSON.parse(await saved(page)) as { beings: unknown[] }).beings).toHaveLength(first);
  await button(page, 'Other boxes').click();
  await button(page, 'Bring back your own box').click();
  expect(await has(only)).toBe(true);
});
