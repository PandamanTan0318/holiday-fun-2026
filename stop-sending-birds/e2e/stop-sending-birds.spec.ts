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

const reply = (page: Page, i: number) => page.locator('.replies button').nth(i);
const day = (page: Page, n: number) => page.getByRole('button', { name: `Day ${n}`, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });

/** Read on from the first day, with one reply for each. */
async function readOn(page: Page, choices: readonly number[]): Promise<void> {
  for (const choice of choices) {
    await reply(page, choice).click();
    await page.getByRole('button', { name: /^Go to bed/ }).click();
  }
}
/** Put the story somewhere without reading up to there. */
async function openAt(page: Page, sent: readonly number[]): Promise<void> {
  await page.evaluate((text) => localStorage.setItem('stop-sending-birds:story', text), JSON.stringify({ sent, evening: false, ending: null }));
  await page.reload();
}

test('read from the first day to an ending, and find it on the home page', async ({ page }) => {
  await expect(page.locator('#tally')).toHaveText('1 present');
  await reply(page, 0).click();
  await expect(heading(page, 'That evening')).toBeFocused();
  await expect(page.locator('article')).toContainText('Gerald');
  await page.getByRole('button', { name: 'Go to bed' }).click();
  await expect(heading(page, 'On the second day')).toBeFocused();
  await expect(page.locator('.love')).toContainText('one is such a lonely number');
  await readOn(page, Array<number>(10).fill(0));
  await expect(heading(page, 'On the twelfth day')).toBeVisible();
  await expect(page.locator('#tally')).toHaveText('364 presents, and 40 cows');
  await page.getByRole('button', { name: /Bring a chair/ }).click();
  await expect(heading(page, 'Room for One More')).toBeFocused();
  await page.reload();
  await expect(heading(page, 'Room for One More')).toBeVisible();
  await page.getByRole('button', { name: 'See the endings' }).click();
  await expect(page.locator('#album li')).toHaveCount(8);
  await expect(page.locator('#album .found')).toHaveText(['Room for One More']);
  await page.getByRole('button', { name: 'Close' }).click();
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'Please Stop Sending Birds' })).toContainText('1 of 8 endings found');
});

test('going back keeps the story until another letter is sent', async ({ page }) => {
  await readOn(page, [0, 1, 2, 0]);
  await expect(day(page, 6)).toBeDisabled();
  await day(page, 2).click();
  await expect(heading(page, 'On the second day')).toBeVisible();
  await page.getByRole('button', { name: 'Never mind, go back to day 5' }).click();
  await expect(heading(page, 'On the fifth day')).toBeVisible();
  await day(page, 3).click();
  await page.reload();
  await expect(heading(page, 'On the fifth day')).toBeVisible();
  await day(page, 3).click();
  await day(page, 4).click();
  await day(page, 5).click();
  await expect(page.getByRole('button', { name: /^Never mind/ })).toHaveCount(0);
  // The same letters again are only read again.
  await day(page, 3).click();
  await reply(page, 2).click();
  await expect(page.locator('article')).toContainText('Thursday');
  await expect(day(page, 5)).toBeEnabled();
  await page.getByRole('button', { name: 'Go to bed' }).click();
  await reply(page, 0).click();
  await page.getByRole('button', { name: 'Go to bed' }).click();
  await expect(heading(page, 'On the fifth day')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Never mind/ })).toHaveCount(0);
  await day(page, 3).click();
  await reply(page, 1).click();
  await expect(page.locator('article')).toContainText('underlined twice');
  await expect(day(page, 4)).toBeDisabled();
});

const ENDINGS = [
  { title: 'Return to Sender', sent: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], says: /all coming back/ },
  { title: 'Overwhelmed Farm Ltd', sent: [2, 0, 2, 0, 2, 2, 0, 2, 0, 2, 2], says: /four pounds/ },
  { title: 'The Birds Have the Deeds', sent: [2, 0, 2, 0, 2, 2, 0, 2, 0, 2, 2], says: /write to the birds/ },
  { title: 'The Larch Row Philharmonic', sent: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], says: /Sit at the front/ },
  { title: 'And Away They Went', sent: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0], says: /look up/ },
  { title: 'Thirteen Walruses Waltzing', sent: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 2], says: /coming for you/ },
  { title: 'Number Twenty-One', sent: [0, 2, 0, 2, 0, 0, 2, 0, 2, 0, 0], says: /number 21/ },
];
for (const { title, sent, says } of ENDINGS) {
  test(`the ending “${title}”`, async ({ page }) => {
    await openAt(page, sent);
    const picture = () => page.locator('canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
    await page.evaluate(() => document.fonts.ready);
    const before = await picture();
    await page.getByRole('button', { name: says }).click();
    await expect(heading(page, title)).toBeFocused();
    await expect.poll(async () => (await picture()) !== before).toBe(true);
    await page.getByRole('button', { name: 'Start again' }).click();
    await expect(heading(page, 'On the first day')).toBeVisible();
  });
}

test('presents arrive one by one, and moving on in the middle is fine', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openAt(page, Array<number>(8).fill(0));
  await reply(page, 0).click();
  await page.getByRole('button', { name: 'Go to bed' }).click();
  const shown = async () => Number.parseInt((await page.locator('#tally').textContent())!, 10);
  expect(await shown()).toBeLessThan(220);
  await reply(page, 0).click();
  await expect.poll(shown).toBe(220);
});

test('everything is there at once when motion is switched off halfway', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openAt(page, Array<number>(8).fill(0));
  await reply(page, 0).click();
  await page.getByRole('button', { name: 'Go to bed' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#tally')).toHaveText('220 presents, and 24 cows', { timeout: 1500 });
});

test('a held key answers only one letter', async ({ page }) => {
  await reply(page, 0).focus();
  await page.keyboard.down('Enter');
  for (let i = 0; i < 5; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(heading(page, 'That evening')).toBeVisible();
});

test('people in the house have something to say', async ({ page }) => {
  await openAt(page, Array<number>(11).fill(0));
  const box = (await page.locator('canvas').boundingBox())!;
  await page.locator('canvas').click({ position: { x: box.width * 0.4, y: box.height * 0.72 } });
  await expect(page.locator('#quip')).toBeVisible();
  await expect(page.locator('#quip')).not.toBeEmpty();
});

test('sound stays off', async ({ page }) => {
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('m');
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('fits every screen', async ({ page }) => {
  await openAt(page, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]);
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1024, height: 700 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size);
    const found = await page.evaluate(() => {
      const article = document.querySelector('article')!;
      const cut = [...document.querySelectorAll<HTMLElement>('h1, h2, header a, button, .card')]
        .filter((part) => part.checkVisibility())
        .filter((part) => {
          const box = part.getBoundingClientRect();
          return box.left < 0 || box.right > innerWidth + 0.5 || part.scrollWidth > part.clientWidth + 1;
        });
      article.scrollTop = article.scrollHeight;
      const last = [...document.querySelectorAll('.replies button')].at(-1)!.getBoundingClientRect();
      const rail = document.querySelector('nav')!.getBoundingClientRect();
      return { cut: cut.map((part) => part.textContent), reachable: last.bottom <= rail.top + 1, rail: rail.bottom <= innerHeight + 0.5, sideways: document.documentElement.scrollWidth > innerWidth, room: article.clientHeight > 130 };
    });
    expect(found, `at ${size.width}`).toEqual({ cut: [], reachable: true, rail: true, sideways: false, room: true });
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
  await readOn(page, [0, 0]);
  await expect(heading(page, 'On the third day')).toBeVisible();
});
