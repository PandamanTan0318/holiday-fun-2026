import { expect, test, type Page } from '@playwright/test';
import { BOX, type Shell } from '../src/shells';
import { LONG, STEPS, toText, type Show } from '../src/show';

const errors: string[] = [];
test.beforeEach(({ page }) => {
  // The whole sky's drawn without a graphics card on CI.
  test.slow();
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

const MINE: Shell = { ...BOX[1]!, id: 'own-0', name: 'Boom ~ Bang' };
const SHOW: Show = { cues: [{ at: 20, x: 0.2, y: 0.6, shell: 'heart' }, { at: 40, x: 0.6, y: 1, shell: 'own-0' }], own: [MINE] };
async function visit(page: Page, show?: Show, address = './'): Promise<void> {
  await page.addInitScript((kept) => {
    if (!kept || localStorage.getItem('stand-well-back:show')) return;
    localStorage.setItem('stand-well-back:show', kept[0]!);
    localStorage.setItem('stand-well-back:spare', kept[1]!);
  }, show ? [toText(show), JSON.stringify(show.own)] : null);
  await page.goto(address);
}
const light = (page: Page): Promise<void> => page.locator('#light').click();
async function tapSky(page: Page, x = 0.5, y = 0.4): Promise<void> {
  const box = (await page.locator('#sky').boundingBox())!;
  await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
}
const kept = (page: Page): Promise<string | null> => page.evaluate(() => localStorage.getItem('stand-well-back:show'));

test('keeps what’s lit while the band plays, and plays it again after a reload', async ({ page }) => {
  await visit(page);
  await light(page);
  await tapSky(page);
  await expect(page.locator('#go')).toHaveText('Strike up the band');
  await page.locator('#go').click();
  await expect(page.locator('#go')).toHaveText('Stop');
  await tapSky(page, 0.4);
  await page.locator('[data-shell="heart"]').click();
  await tapSky(page, 0.6);
  await page.locator('#go').click({ delay: 20 });
  await expect(page.locator('#go')).toHaveText('Put on the show');
  expect((await kept(page))!.length).toBe(12);
  await page.reload();
  await light(page);
  await expect(page.locator('#go')).toHaveText('Put on the show');
  await page.locator('#back').dblclick();
  await expect(page.locator('#go')).toHaveText('Strike up the band');
  await expect(page.locator('#go')).toBeFocused();
});

test('reads the review once it’s over', async ({ page }) => {
  await visit(page, SHOW);
  await light(page);
  // From the last bar.
  await page.locator('#line').focus();
  for (let i = 0; i < 16; i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('#go')).toHaveText('Play from bar 16');
  await page.locator('#go').click();
  await expect(page.locator('#paper')).toBeVisible({ timeout: (LONG - (STEPS / 16) * 15 * 0.3125 + 20) * 1000 });
  await expect(page.locator('#headline')).toHaveText('Two fireworks let off');
  await expect(page.locator('#letters li')).toHaveCount(8);
  await page.locator('#shut-paper').click();
  await expect(page.locator('#go')).toHaveText('Put on the show');
  await expect(page.locator('#go')).toBeFocused();
});

test('packs a shell, names it, and throws it away', async ({ page }) => {
  await visit(page);
  await light(page);
  await page.locator('#pack').click();
  await expect(page.locator('#bench-name')).toBeFocused();
  await page.locator('#pots button').nth(3).click();
  await page.locator('#shell').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('5');
  await page.keyboard.press('Space');
  await expect(page.locator('#shell-at')).toHaveText('Upper centre, blue');
  await expect(page.locator('#shell [data-slot][fill="#3f8cff"]')).toHaveCount(6);
  await expect(page.locator('#shell [data-slot][fill="#ffd93b"]')).toHaveCount(1);
  await page.locator('#size button').first().focus();
  await page.keyboard.press('8');
  await expect(page.locator('#size button').first()).toBeFocused();
  await expect(page.locator('#pots button').nth(8)).toHaveAttribute('aria-checked', 'true');
  await page.locator('#name').fill('Aunt ~ Vi 3');
  await page.locator('#try').click();
  await page.locator('#shut-bench').click();
  const tile = page.locator('.tile', { hasText: 'Aunt ~ Vi 3' });
  await expect(tile).toBeFocused();
  await page.reload();
  await light(page);
  await tile.click();
  await page.locator('#repack').click();
  await page.locator('#bin').click();
  await expect(tile).toHaveCount(0);
  await expect(page.locator('#pack')).toBeFocused();
});

test('somebody else’s show leaves yours alone, until you keep it', async ({ page }) => {
  const theirs: Show = { cues: [{ at: 1, x: 0.5, y: 0.5, shell: 'own-0' }], own: [{ ...MINE, name: 'Theirs', size: 0 }] };
  await visit(page, SHOW, `./#show=${toText(theirs)}`);
  await expect(page.locator('#pitch')).toContainText('one of them');
  await page.locator('#light').click();
  await tapSky(page);
  await page.locator('#go').click();
  expect(await kept(page)).toBe(toText(SHOW));
  // The second click would land on whatever's moved into its place.
  await page.locator('#mine').dblclick();
  await expect(page.locator('.tile.own')).toHaveText('Boom ~ Bang');
  expect(await kept(page)).toBe(toText(SHOW));
  await expect(page.locator('#says')).toBeEmpty();
  expect(new URL(page.url()).hash).toBe('');
  await page.goBack();
  await expect(page.locator('#light')).toHaveText('Watch the show');

  await page.goto(`./#show=${toText(theirs)}`);
  await page.locator('#light').click();
  await page.locator('#go').click();
  await page.locator('#adopt').click();
  await expect(page.locator('.tile.own')).toHaveCount(2);
  expect(await kept(page)).toBe(toText(theirs));
});

test('clears the show, and puts it back', async ({ page }) => {
  await visit(page, SHOW);
  await light(page);
  await page.locator('#wipe').click();
  await expect(page.locator('#go')).toHaveText('Strike up the band');
  await page.getByRole('button', { name: 'Put it back' }).click();
  expect(await kept(page)).toBe(toText(SHOW));
  await page.locator('#open-requests').click();
  await expect(page.locator('#asked li')).toHaveCount(8);
  await page.keyboard.press('Escape');
  await expect(page.locator('#requests')).toBeHidden();
});

test('lights fireworks from the keyboard, with less moving about', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await visit(page);
  await page.locator('#light').press('Enter');
  await expect(page.locator('#sky')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#cross')).toBeVisible();
  await page.keyboard.press('5');
  await expect(page.locator('[data-shell="heart"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#go').press('Enter');
  await expect(page.locator('#sky')).toBeFocused();
  await page.keyboard.press('Space');
  await expect.poll(() => kept(page)).toHaveLength(7);
});

test('everything fits, on the smallest phone too', async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 844], [568, 320], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await visit(page, SHOW);
    await expect(page.locator('a[href="../"]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#light')).toBeInViewport({ ratio: 1 });
    await light(page);
    for (const id of ['#go', '#wipe', '#send']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('#pack').click();
    await expect(page.locator('#shut-bench')).toBeInViewport({ ratio: 1 });
    await page.locator('#shut-bench').click();
  }
});
