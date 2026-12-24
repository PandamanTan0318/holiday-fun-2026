import { expect, test, type Page } from '@playwright/test';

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

/** Somewhere in the field, which is on its side on a phone. */
async function spot(page: Page, x: number, y: number): Promise<[number, number]> {
  const box = (await page.locator('#snow').boundingBox())!;
  return box.height > box.width ? [box.x + (y / 800) * box.width, box.y + (x / 1200) * box.height] : [box.x + (x / 1200) * box.width, box.y + (y / 800) * box.height];
}
/** The middle of whatever wool there is to be seen outside the fold, and the bit of it furthest from the gate. */
const wool = (page: Page) =>
  page.locator('#snow').evaluate((snow: HTMLCanvasElement) => {
    const { width, height } = snow;
    const { data } = snow.getContext('2d')!.getImageData(0, 0, width, height);
    const upright = height > width;
    let last: { x: number; y: number } | null = null;
    let far = 0;
    for (let row = 0; row < height; row += 2)
      for (let col = 0; col < width; col += 2) {
        const i = (row * width + col) * 4;
        // The colour of nothing else on the first page, but for a stripe on the sock.
        if (data[i] !== 253 || data[i + 1] !== 248 || data[i + 2] !== 234) continue;
        // Wool is above the feet, which on a phone is further from the gate than the sheep is.
        const x = upright ? (row / height) * 1200 + 32 : (col / width) * 1200;
        const y = upright ? (col / width) * 800 : (row / height) * 800;
        const away = Math.hypot(x - 940, y - 395);
        if (x > 935 || away < far || Math.hypot(x - 570, y - 645) < 45) continue;
        far = away;
        last = { x, y };
      }
    return last;
  });

/** Get behind whoever is furthest from the gate, again and again. */
async function herd(page: Page): Promise<void> {
  const done = page.getByRole('dialog');
  let dog = { x: 130, y: 640 };
  for (let go = 0; go < 500 && !(await done.isVisible()); go++) {
    const sheep = await wool(page);
    if (sheep) {
      const long = Math.hypot(940 - sheep.x, 395 - sheep.y) || 1;
      const way = { x: (940 - sheep.x) / long, y: (395 - sheep.y) / long };
      const ahead = (dog.x - sheep.x) * way.x + (dog.y - sheep.y) * way.y;
      const side = (dog.x - sheep.x) * way.y - (dog.y - sheep.y) * way.x > 0 ? 1 : -1;
      // Round them, not through them.
      dog = ahead > -20 ? { x: sheep.x + way.y * 200 * side - way.x * 60, y: sheep.y - way.x * 200 * side - way.y * 60 } : { x: sheep.x - way.x * 80, y: sheep.y - way.y * 80 };
      dog = { x: Math.max(20, Math.min(1180, dog.x)), y: Math.max(20, Math.min(780, dog.y)) };
      await page.mouse.move(...(await spot(page, dog.x, dog.y)));
    }
    await page.waitForTimeout(90);
  }
  await expect(done).toBeVisible();
}

test('herds the first flock in, and turns the page', async ({ page }) => {
  test.slow();
  await button(page, 'Begin').click();
  await expect(page.getByRole('heading', { name: 'Of the Flock' })).toBeVisible();
  await expect(page.locator('#speech')).toContainText('Fear not!');
  await expect(page.locator('#tally')).toHaveText('None yet. 6 to come in');
  await herd(page);
  await expect(page.locator('#tally')).toHaveText('Sethera. 6 of 6 in');
  await expect(page.getByRole('dialog', { name: 'Sethera. That’s all of them.' })).toContainText('Must have been you.');
  await settle(page);
  await button(page, 'Turn the page').click();
  await expect(page.getByRole('heading', { name: 'Of the Gap in the Wall' })).toBeVisible();
  await page.reload();
  await expect(button(page, 'Go on to page ii')).toBeVisible();
  await expect(button(page, /Page i, Of the Flock, .*(second|:)/)).toBeVisible();
});

test('barks with one thumb while the other steers', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Needs thumbs.');
  await button(page, /Of the Flock/).tap();
  await settle(page);
  const [x, y] = await spot(page, 300, 700);
  const box = (await page.locator('#bark').boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  const first = { x, y, id: 1 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, { x: box.x + 20, y: box.y + 20, id: 2 }] });
  await expect(page.locator('body')).toHaveClass(/startled/);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
});

test('goes by keyboard, picks up a sock and hangs it out', async ({ page }) => {
  await button(page, /Page i, Of the Flock/).click();
  await expect(page.locator('#snow')).toBeFocused();
  // The dog starts at 130, 640 and the sock is at 560, 650, whichever way up that is.
  const upright = await page.locator('#snow').evaluate((snow) => snow.clientHeight > snow.clientWidth);
  const along = upright ? 'ArrowDown' : 'ArrowRight';
  await page.keyboard.down(along);
  await expect(page.locator('#story .hung')).toHaveCount(1, { timeout: 15_000 });
  await page.keyboard.up(along);
  await button(page, 'All the pages').click();
  await expect(button(page, 'Page i, Of the Flock, sock found')).toBeFocused();
  await expect(page.locator('#so-far')).toHaveText('0 of 12 done, and 1 of 12 odd socks found.');
});

test('Space barks, whatever the mouse pressed last', async ({ page }) => {
  await button(page, /Of the Sleepers/).click();
  await settle(page);
  const sound = button(page, 'Sound');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Space');
  await expect(page.locator('body')).toHaveClass(/startled/);
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  // But a button that was tabbed to is a button.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(sound).toBeFocused();
  await page.keyboard.press('Space');
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
});

test('starts again, and survives being turned round', async ({ page }) => {
  await button(page, /A blank page/).click();
  await expect(page.getByRole('heading', { name: 'Of a Blank Page' })).toBeVisible();
  await settle(page);
  const { width, height } = page.viewportSize()!;
  const wide = await page.locator('#snow').evaluate((snow) => snow.clientWidth > snow.clientHeight);
  await page.setViewportSize({ width: Math.min(width, height), height: Math.max(width, height) });
  if (wide) await page.setViewportSize({ width: 412, height: 839 });
  else await page.setViewportSize({ width: 839, height: 412 });
  await expect.poll(() => page.locator('#snow').evaluate((snow) => snow.clientWidth > snow.clientHeight)).toBe(!wide);
  await button(page, 'Start this page again').click();
  await expect(page.locator('#tally')).toContainText('None yet.');
});

test('fits small screens', async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await button(page, /Of the Contrary Sheep/).click();
    // Everybody has their say, then there's the longest tip of all.
    await expect(page.locator('#speech')).toHaveClass('tip', { timeout: 20_000 });
    const story = (await page.locator('#story').boundingBox())!;
    const speech = (await page.locator('#speech').boundingBox())!;
    expect(speech.y).toBeGreaterThanOrEqual(story.y);
    expect(speech.y + speech.height).toBeLessThanOrEqual(story.y + story.height);
    for (const thing of ['header', '#story', '#snow', '#foot', '#bark']) {
      const box = (await page.locator(thing).boundingBox())!;
      expect(box.x, thing).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, thing).toBeLessThanOrEqual(size.width + 0.5);
      expect(box.y + box.height, thing).toBeLessThanOrEqual(size.height + 0.5);
    }
    await button(page, 'All the pages').click();
    await settle(page);
  }
});
