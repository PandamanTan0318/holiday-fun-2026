import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const cheers = (page: Page) => page.locator('#cheers');
const place = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name},`) });
async function begin(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Take off' }).click();
  await page.getByRole('button', { name: 'Understood' }).click();
}
async function fly(page: Page, name: string): Promise<void> {
  await place(page, name).click();
  await page.getByRole('button', { name: 'Fly', exact: true }).click();
  await expect(page.locator('#card-name')).toHaveText(name);
}

test('flies from one midnight to the next, and back again', async ({ page }) => {
  await begin(page);
  await fly(page, 'Suva');
  await expect(page.locator('#card')).toContainText('A new stamp in the passport');
  await page.getByRole('button', { name: 'Where next?' }).click();
  await expect(cheers(page)).toHaveText('3 cheers');
  // Midnight's been and gone in New Zealand.
  await expect(place(page, 'Auckland')).toHaveCount(0);
  await fly(page, 'Nouméa');
  await page.getByRole('button', { name: 'Where next?' }).click();
  await expect(cheers(page)).toHaveText('6 cheers');
  await page.locator('#undo').click();
  await expect(cheers(page)).toHaveText('3 cheers');
});

test('shows the flight itself when nobody’s asked it not to', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await begin(page);
  await place(page, 'Suva').click();
  await page.getByRole('button', { name: 'Fly', exact: true }).click();
  await expect(page.locator('body')).toHaveClass('aloft');
  await expect(page.locator('#card-name')).toHaveText('Suva', { timeout: 15_000 });
});

test('can be played from the keyboard', async ({ page }) => {
  await page.locator('#begin').press('Enter');
  await page.locator('#roger').press('Enter');
  await place(page, 'Suva').press('Enter');
  await page.locator('#fly').press('Enter');
  await page.locator('#onward').press('Enter');
  await expect(page.locator('#board-name')).toBeFocused();
  // Escape puts a card away too.
  await place(page, 'Nouméa').press('Enter');
  await page.locator('#fly').press('Enter');
  await expect(page.locator('#card-name')).toHaveText('Nouméa');
  await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  await expect(cheers(page)).toHaveText('6 cheers');
});

test('picks a place from its pin on the globe', async ({ page }) => {
  await begin(page);
  await page.waitForTimeout(300);
  // The world has turned to face the first midnight on Earth.
  const { x, y, width, height } = (await page.locator('#over').boundingBox())!;
  await page.mouse.click(x + width / 2, y + height / 2 - 2);
  await expect(page.locator('#ticket')).toContainText('Kiritimati');
});

test('keeps the telegram open for a double click, and a press on its edge', async ({ page }) => {
  await page.getByRole('button', { name: 'Take off' }).dblclick();
  await expect(page.locator('#briefing')).toBeVisible();
  await page.waitForTimeout(450);
  const { x, y } = (await page.locator('#briefing').boundingBox())!;
  await page.mouse.click(x + 10, y + 60);
  await expect(page.locator('#briefing')).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(page.locator('#briefing')).toBeHidden();
});

test('hands in a report, carries on, and goes on to the next baby', async ({ page }) => {
  await begin(page);
  await fly(page, 'Suva');
  await page.getByRole('button', { name: 'Where next?' }).click();
  await place(page, 'Nouméa').click();
  await page.getByRole('button', { name: 'Call it a night' }).click();
  await page.getByRole('button', { name: 'Carry on flying' }).click();
  // Nothing's left half picked.
  await expect(page.locator('#fly')).toHaveCount(0);
  await page.locator('#undo').click();
  await page.getByRole('button', { name: /later flights/ }).click();
  await fly(page, 'Baker Island');
  // A double click hands it in, and stops there.
  await page.locator('#onward').dblclick();
  await expect(page.getByRole('heading', { name: 'Left With a Neighbour' })).toBeVisible();
  await expect(page.locator('#figures')).toContainText('1 of a possible');
  await page.getByRole('button', { name: 'See the best way round' }).click();
  await expect(page.locator('#ticket')).toContainText('The best way round');
  await page.getByRole('button', { name: 'Hand in the report' }).click();
  await page.getByRole('button', { name: 'Next year: 2028' }).click();
  await expect(page.locator('#briefing-name')).toContainText('2028');
});

test('remembers the night, the stamps and the sound', async ({ page }) => {
  await begin(page);
  await fly(page, 'Suva');
  await page.getByRole('button', { name: 'Where next?' }).click();
  await page.locator('#sound').click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Passport' }).click();
  await expect(page.locator('#count')).toContainText('1 of 83');
  await page.locator('#stamps').getByRole('button', { name: 'Suva' }).click();
  await expect(page.locator('#party')).toContainText('Drums');
  await page.getByRole('button', { name: 'Back to the passport' }).click();
  await expect(page.locator('#stamps').getByRole('button', { name: 'Suva' })).toBeFocused();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(cheers(page)).toHaveText('3 cheers');
});

test('fits every screen', async ({ page }) => {
  test.slow();
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await begin(page);
    await place(page, 'Suva').click();
    const cut = await page.locator('#board, #top, #ticket, #fly, #mood, header, .flight .to').evaluateAll((parts: Element[]) =>
      parts
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.left < 0 || box.right > innerWidth || part.scrollWidth > part.clientWidth + 1;
        })
        .map((part) => `${part.tagName}#${part.id} ${part.className}`),
    );
    expect(cut, `at ${size.width}`).toEqual([]);
    await expect(page.locator('#fly')).toBeInViewport({ ratio: 1 });
    await page.locator('#fly').click();
    await expect(page.locator('#card-name')).toHaveText('Suva');
  }
});

test('draws the whole world, from every side', async ({ page }) => {
  await begin(page);
  await page.locator('#over').focus();
  const picture = () => page.locator('#over').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  for (let i = 0; i < 12; i++) {
    const before = await picture();
    for (let step = 0; step < 5; step++) await page.keyboard.press('ArrowRight');
    // It stops drawing if anything goes wrong.
    await expect.poll(async () => (await picture()) !== before).toBe(true);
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
  await begin(page);
  await fly(page, 'Suva');
});
