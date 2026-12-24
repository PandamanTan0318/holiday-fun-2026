import { expect, test, type Page } from '@playwright/test';
import { SOLUTIONS } from '../../tests/some-assembly-required/solutions';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(problems).toEqual([]));

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const status = (page: Page) => page.getByRole('status');
const met = (page: Page) => page.locator('#wishes .met');

async function open(page: Page, hash = ''): Promise<void> {
  await page.goto(`./${hash}`);
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
}
/** Cut the cam in the vice with the keyboard. */
async function cut(page: Page, cam: string): Promise<void> {
  const sliders = page.locator('#notches input');
  for (const [i, level] of [...cam].entries()) await sliders.nth(i).fill(level);
}
async function wholeTurn(page: Page): Promise<void> {
  await page.getByRole('slider', { name: 'The handle' }).focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
}
const saved = (toys: Record<string, readonly string[]>, done: boolean) => JSON.stringify(Object.fromEntries(Object.entries(toys).map(([id, cams]) => [id, { cams, done }])));

test('make the first toy, and it is remembered', async ({ page }) => {
  await open(page);
  await button(page, 'Start with the robin').click();
  await expect(page.getByRole('heading', { name: 'Robin in a pudding' })).toBeFocused();
  await button(page, 'A clue').click();
  await expect(status(page)).toContainText('Pull the rim out in two places');
  await cut(page, '400000400000');
  await expect(met(page)).toHaveCount(2);
  await expect(status(page)).toContainText('give it one whole turn');
  await wholeTurn(page);
  await expect(status(page)).toContainText('It gave me quite a turn');
  await button(page, 'Next: A fair go on the see-saw').click();
  await expect(page.getByRole('heading', { name: 'A fair go on the see-saw' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Robin in a pudding Sold/ })).toBeVisible();
  await page.reload();
  await expect(button(page, 'Next: A fair go on the see-saw')).toBeVisible();
});

test('drag the rim, turn the handle by hand, and undo', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Playwright cannot drag by touch');
  await open(page, '#pudding');
  const dial = page.locator('#dial svg');
  await dial.scrollIntoViewIfNeeded();
  const box = (await dial.boundingBox())!;
  const at = (hour: number, r: number): [number, number] => {
    const a = (hour / 12) * Math.PI * 2;
    return [box.x + box.width / 2 + (Math.sin(a) * r * box.width) / 320, box.y + box.height / 2 - (Math.cos(a) * r * box.width) / 320];
  };
  const level = (hour: number) => page.locator('#notches input').nth(hour).inputValue();
  await page.mouse.move(...at(3, 80));
  await page.mouse.down();
  await page.mouse.move(...at(3, 120), { steps: 4 });
  await page.mouse.up();
  expect(await level(3)).toBe('4');
  // All the way round in a hurry, and nothing is skipped.
  await page.mouse.move(...at(6, 45));
  await page.mouse.down();
  await page.mouse.move(...at(9, 45), { steps: 2 });
  await page.mouse.up();
  expect(await Promise.all([6, 7, 8, 9].map(level))).toEqual(['0', '0', '0', '0']);
  await button(page, 'Undo').click();
  expect(await level(7)).toBe('2');
  expect(await level(3)).toBe('4');
  await page.keyboard.press('Control+z');
  expect(await level(3)).toBe('2');

  const handle = page.getByRole('slider', { name: 'The handle' });
  await handle.scrollIntoViewIfNeeded();
  const dialBox = (await handle.boundingBox())!;
  const middle = { x: dialBox.x + dialBox.width / 2, y: dialBox.y + dialBox.height / 2 };
  await page.mouse.move(middle.x, middle.y - 30);
  await page.mouse.down();
  await page.mouse.move(middle.x + 30, middle.y, { steps: 6 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuetext', '3 o’clock');
});

test('leaving in the middle of a cut leaves the next toy alone', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Playwright cannot drag by touch');
  await open(page);
  await button(page, 'Start with the robin').click();
  const dial = page.locator('#dial svg');
  await dial.scrollIntoViewIfNeeded();
  const box = (await dial.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y - 70);
  await page.mouse.down();
  // Right through the hub and out at six o’clock, which is still only twelve.
  await page.mouse.move(x, y + 90, { steps: 12 });
  await page.goBack();
  await page.evaluate(() => (location.hash = 'seesaw'));
  await expect(page.getByRole('heading', { name: 'A fair go on the see-saw' })).toBeVisible();
  await page.mouse.move(x + 80, y, { steps: 6 });
  await page.mouse.up();
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('some-assembly-required:toys')!) as unknown);
  expect(kept).toEqual({ pudding: { cams: ['022222222222'], done: false } });
});

test('every order can be done on the page', async ({ page }) => {
  test.slow();
  await open(page);
  for (const [id, cams] of Object.entries(SOLUTIONS)) {
    await open(page, `#${id}`);
    const wheels = page.locator('#wheels button');
    for (const [i, cam] of cams.entries()) {
      if (cams.length > 1) await wheels.nth(i).click();
      await cut(page, cam);
    }
    await wholeTurn(page);
    await expect(page.locator('#bench'), id).toHaveClass(/finished/);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.sold')).toHaveCount(10);
  await expect(button(page, 'Make one of your own')).toBeVisible();
});

test('a toy that works can be broken and mended', async ({ page }) => {
  await open(page);
  await page.evaluate((toys) => localStorage.setItem('some-assembly-required:toys', toys), saved({ pudding: SOLUTIONS.pudding! }, true));
  await open(page, '#pudding');
  await page.reload();
  await expect(status(page)).toContainText('quite a turn');
  await cut(page, '444444444444');
  await expect(button(page, 'A clue')).toBeVisible();
  // Also after leaving it like that.
  await page.reload();
  await expect(status(page)).toBeEmpty();
  await cut(page, SOLUTIONS.pudding![0]!);
  await wholeTurn(page);
  await expect(status(page)).toContainText('quite a turn');
});

test('make one of your own, and send it', async ({ page, context }) => {
  await open(page, '#own');
  await page.locator('[data-wheel="2"]').dispatchEvent('click');
  await page.getByLabel('On this cam').focus();
  await page.getByLabel('On this cam').selectOption('A tree');
  await expect(page.getByLabel('On this cam')).toBeFocused();
  await page.getByLabel('Goes round twice as fast').check();
  await button(page, 'Undo').click();
  await expect(page.getByLabel('Goes round twice as fast')).not.toBeChecked();
  await expect(page.locator('#wheels button').nth(2)).toHaveText('A tree');
  await cut(page, '432100000000');
  const code = await page.evaluate(() => localStorage.getItem('some-assembly-required:own'));

  const friend = await context.newPage();
  await friend.goto('./');
  await friend.evaluate(() => localStorage.setItem('some-assembly-required:own', `0${'10444444444444'.repeat(4)}`));
  await friend.goto(`./#own=${code}`);
  await friend.reload();
  await expect(friend.getByRole('heading', { name: 'Somebody made you this' })).toBeVisible();
  const mine = () => friend.evaluate(() => localStorage.getItem('some-assembly-required:own'));
  await cut(friend, '400000000000');
  expect(await mine()).toBe(`0${'10444444444444'.repeat(4)}`);
  await button(friend, 'Keep it as mine').click();
  expect(await mine()).toContain('400000000000');
  // Keeping it again loses nothing.
  await friend.goto(`./#own=${await friend.evaluate(() => localStorage.getItem('some-assembly-required:own'))}`);
  await button(friend, 'Keep it as mine').click();
  await friend.reload();
  await button(friend, 'Swap for my old one').click();
  expect(await mine()).toBe(`0${'10444444444444'.repeat(4)}`);
  await friend.close();
});

test('a broken link says so, and a strange address is the shelf', async ({ page }) => {
  await open(page, '#own=123');
  await expect(status(page)).toContainText('lost a piece');
  await expect(page).toHaveURL(/#own$/);
  await page.evaluate(() => (location.hash = 'own=456'));
  await expect(page).toHaveURL(/#own$/);
  await expect(status(page)).toContainText('lost a piece');
  await open(page, '#%');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Some Assembly Required' })).toBeVisible();
});

test('Back goes to the shelf', async ({ page }) => {
  await open(page);
  await button(page, 'Start with the robin').click();
  await page.goBack();
  await expect(button(page, 'Start with the robin')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Robin in a pudding/ })).toBeFocused();
});

test('runs by itself, and stops', async ({ page }) => {
  await open(page, '#pudding');
  const handle = page.getByRole('slider', { name: 'The handle' });
  await expect(handle).toHaveAttribute('aria-valuetext', '12 o’clock');
  await button(page, 'Let it run').click();
  await expect(handle).toHaveAttribute('aria-valuetext', '2 o’clock');
  await button(page, 'Stop').click();
  const crank = () => page.locator('[data-crank]').last().getAttribute('transform');
  const before = await crank();
  await page.waitForTimeout(200);
  expect(await crank()).toBe(before);
});

test('fits every screen', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 568, height: 320 }, { width: 844, height: 390 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    for (const hash of ['', '#choir', '#clock', '#own']) {
      await open(page, hash);
      const spill = await page.evaluate(() => [...document.querySelectorAll('h1, h2, button, #wishes li, select, p')].filter((element) => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && !element.closest('#notches') && (box.left < 0 || box.right > innerWidth + 1 || element.scrollWidth > element.clientWidth + 1);
      }).map((element) => element.textContent));
      expect(spill, `${hash} at ${size.width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  }
});
