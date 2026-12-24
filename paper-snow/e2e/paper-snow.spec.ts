import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  // Animations are looked at by hand. Without them the tests are quick and steady.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});

test.afterEach(() => expect(problems).toEqual([]));

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const inWindow = (page: Page) => page.locator('#hung button');

/** Drag the scissors through points given as shares of the space for the paper. */
async function snip(page: Page, points: readonly (readonly [number, number])[]): Promise<void> {
  const box = (await page.locator('#paper').boundingBox())!;
  // The wedge fills the height, or the width on narrow screens. Points are measured from its middle.
  const at = ([x, y]: readonly [number, number]) => [box.x + box.width / 2 + x * box.height, box.y + y * box.height] as const;
  await page.mouse.move(...at(points[0]!));
  await page.mouse.down();
  for (const point of points.slice(1)) await page.mouse.move(...at(point), { steps: 6 });
  await page.mouse.up();
}
const NOTCH = [[-0.27, 0.3], [-0.03, 0.36], [-0.27, 0.46]] as const;

async function hangOne(page: Page): Promise<void> {
  await button(page, 'Snip for me').click();
  await button(page, 'Unfold it').click();
  await button(page, 'Hang it up').click();
}

test('cut, unfold and hang a snowflake', async ({ page }) => {
  await expect(button(page, 'Undo')).toBeDisabled();
  await snip(page, NOTCH);
  await expect(button(page, 'Undo')).toBeEnabled();
  await button(page, 'Unfold it').click();
  await expect(page.locator('#hint')).toHaveText('There it is.');
  await button(page, 'Hang it up').click();
  await expect(inWindow(page)).toHaveCount(1);
  await page.reload();
  await button(page, 'Window (1)').click();
  await expect(inWindow(page)).toHaveCount(1);
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'Paper Snow' })).toContainText('1 snowflake in the window');
});

test('undo, and cuts that do not work', async ({ page }) => {
  await snip(page, [[-0.3, 0.7], [-0.25, 0.75], [-0.3, 0.8]]);
  await expect(page.locator('#hint')).toContainText('Nothing came off');
  // From top to bottom, just inside both folds, is one cut too many.
  await snip(page, [[0, -0.04], [0, 0.5], [0, 1.03]]);
  await expect(button(page, 'Undo')).toBeDisabled();
  await snip(page, NOTCH);
  await page.keyboard.press('z');
  await expect(button(page, 'Undo')).toBeDisabled();
});

test('punch with a click or a tap, and with the keyboard', async ({ page, hasTouch }) => {
  await button(page, 'Star punch').click();
  const paper = page.locator('#paper');
  await (hasTouch ? paper.tap() : paper.click());
  await expect(button(page, 'Undo')).toBeEnabled();
  await button(page, 'Undo').click();
  await paper.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(button(page, 'Undo')).toBeEnabled();
});

test('paper and points can be changed without losing cuts', async ({ page }) => {
  await snip(page, NOTCH);
  await button(page, 'Gingham').click();
  await button(page, '8 points').click();
  await expect(button(page, '8 points')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Undo')).toBeEnabled();
  await page.reload();
  await expect(button(page, 'Gingham')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Undo')).toBeEnabled();
});

test('a link opens as a folded snowflake', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await hangOne(page);
  await button(page, 'Copy link').click();
  await expect(page.locator('#note')).toContainText('Link copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('/paper-snow/#f=');

  // Something of their own is on the table when it arrives.
  await button(page, 'Table').click();
  await snip(page, NOTCH);
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.locator('#hint')).toHaveText('Someone cut you a snowflake.');
  await button(page, 'Unfold it').click();
  await button(page, 'Hang it up').click();
  await expect(inWindow(page)).toHaveCount(2);
  await button(page, 'Table').click();
  await expect(button(page, 'Undo')).toBeEnabled();
});

test('a damaged link opens an ordinary table', async ({ page }) => {
  await page.goto('about:blank');
  await page.goto(new URL('#f=AQEAnonsense', test.info().project.use.baseURL).href);
  await expect(button(page, 'Undo')).toBeDisabled();
});

test('take down, put back, move and change a snowflake', async ({ page }) => {
  await hangOne(page);
  await button(page, 'Take down').click();
  await expect(inWindow(page)).toHaveCount(0);
  await button(page, 'Put it back').click();
  await expect(inWindow(page)).toHaveCount(1);

  const before = (await inWindow(page).boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 + 60, before.y + before.height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  const after = (await inWindow(page).boundingBox())!;
  expect(after.x - before.x).toBeGreaterThan(40);

  await button(page, 'Cut more').click();
  await expect(button(page, 'Undo')).toBeEnabled();
  await button(page, 'Unfold it').click();
  await button(page, 'Hang it up').click();
  await expect(inWindow(page)).toHaveCount(1);
});

test('gives a picture and a pattern to print', async ({ page }) => {
  await page.evaluate(() => (window.print = () => undefined));
  await hangOne(page);
  await button(page, 'Print pattern').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#printout li')).toHaveCount(6);
  await expect(page.locator('#printout svg').first()).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  const download = page.waitForEvent('download');
  await button(page, 'Save picture').click();
  expect((await download).suggestedFilename()).toBe('paper-snowflake.png');
});

test('fits every screen', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll('h1, button, .hint, #paper')]
        .filter((part) => (part as HTMLElement).checkVisibility({ visibilityProperty: true }))
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight || box.height < 4;
        })
        .map((part) => part.id || part.textContent),
    );
    expect(cut, `at ${size.width}`).toEqual([]);
    expect((await page.locator('#paper').boundingBox())!.height, `at ${size.width}`).toBeGreaterThan(120);
  }
});

test('an unfinished sheet outlives a gift that is never put away', async ({ page }) => {
  await snip(page, NOTCH);
  const mine = await page.evaluate(() => localStorage.getItem('paper-snow:table'));
  await page.evaluate(() => (location.hash = '#f=AQEAAA'));
  await expect(page.locator('#hint')).toHaveText('Someone cut you a snowflake.');
  await button(page, 'Unfold it').click();
  // A second one arrives before the first is put away.
  await page.evaluate(() => (location.hash = '#f=AQEAAA'));
  await expect(page.locator('#hint')).toHaveText('Someone cut you a snowflake.');
  await button(page, 'Window (0)').click();
  await page.reload();
  await expect(button(page, 'Undo')).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem('paper-snow:table'))).toBe(mine);
});

test('the keyboard keeps its place, and a held key does one thing', async ({ page }) => {
  await button(page, 'Snip for me').click();
  await button(page, 'Unfold it').focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(button(page, 'Hang it up')).toBeFocused();
  await expect(inWindow(page)).toHaveCount(0);
  await button(page, 'Fold it back up').press('Enter');
  await expect(button(page, 'Unfold it')).toBeFocused();
  // It does not unfold until it has finished folding up.
  await expect(async () => {
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'open', { timeout: 100 });
  }).toPass();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Done')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#paper')).toBeFocused();
});

test('a second finger does not spoil a cut', async ({ page }) => {
  await page.locator('#paper').evaluate((paper, notch) => {
    const box = paper.getBoundingClientRect();
    const table = document.querySelector('#table') as HTMLElement;
    table.setPointerCapture = () => undefined; // Made-up pointers cannot be captured.
    const send = (type: string, id: number, [x, y]: readonly [number, number]): void => {
      paper.dispatchEvent(new PointerEvent(type, {
        bubbles: true, pointerId: id, isPrimary: id === 1, pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, buttons: 1,
        clientX: box.x + box.width / 2 + x * box.height, clientY: box.y + y * box.height,
      }));
    };
    send('pointerdown', 1, notch[0]);
    send('pointermove', 1, notch[1]);
    send('pointerdown', 2, [0.2, 0.9]);
    send('pointermove', 2, [0.1, 0.9]);
    send('pointerup', 2, [0.1, 0.9]);
    send('pointermove', 1, notch[2]);
    send('pointerup', 1, notch[2]);
  }, NOTCH);
  await expect(button(page, 'Undo')).toBeEnabled();
});

test('takes a picture of the window once something hangs in it', async ({ page }) => {
  await hangOne(page);
  await button(page, 'Done').click();
  const download = page.waitForEvent('download');
  await button(page, 'Save a picture').click();
  expect((await download).suggestedFilename()).toBe('paper-snow-window.png');
  await inWindow(page).focus();
  await page.keyboard.press('Enter');
  await button(page, 'Take down').click();
  await expect(button(page, 'Save a picture')).toBeHidden();
});
