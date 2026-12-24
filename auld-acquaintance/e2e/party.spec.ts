import { expect, test, type Page } from '@playwright/test';
import { described } from '../src/face';
import { guest, invited, lookAt } from '../src/guests';
import { BLANK, type Book } from '../src/store';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  // An evening goes six times as fast.
  await page.addInitScript(() => {
    const now = performance.now.bind(performance);
    performance.now = () => now() * 6;
  });
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

/** Turns up with some of it already done. Takes as long as it likes, unless told not to. */
async function turnUp(page: Page, some: Partial<Book>): Promise<void> {
  await page.evaluate((text) => localStorage.setItem('auld-acquaintance:book', text), JSON.stringify({ ...BLANK, patient: true, ...some }));
  await page.reload();
}
const book = (page: Page): Promise<Book> => page.evaluate(() => JSON.parse(localStorage.getItem('auld-acquaintance:book') ?? '{}') as Book);
const heading = (page: Page) => page.locator('#prompt');
const next = (page: Page) => page.locator('#next');
/** Presses whatever’s right, for whoever’s in front of you. */
async function play(page: Page, party: number, until: RegExp): Promise<void> {
  const people = invited(party).map((each) => ({ name: each.name, look: described(lookAt(each, party)), asks: each.story.map((step) => step.ask) }));
  await expect(async () => {
    const stop = await page.evaluate(
      ({ people, until }) => {
        const prompt = document.querySelector('#prompt')!.textContent;
        if (new RegExp(until).test(prompt)) return true;
        const press = (button: Element | null | undefined): void => (button as HTMLElement | null)?.click();
        const next = document.querySelector<HTMLElement>('#next')!;
        const open = [...document.querySelectorAll<HTMLButtonElement>('#choices button:enabled')];
        const seen = [...document.querySelectorAll('#who > svg:not(.off)')].map((each) => each.getAttribute('aria-label')!)[0] ?? '';
        const person = people.find((each) => seen.includes(each.look));
        if (!next.hidden) press(next);
        else if (prompt.startsWith('Which one')) press(open.find((each) => people.some(({ name, look }) => prompt.includes(`${name}?`) && look === each.getAttribute('aria-label'))));
        else if (prompt.startsWith('Ask')) press(open.find((each) => people.some(({ name, asks }) => prompt.includes(name) && asks.includes(each.textContent))));
        else if (prompt === 'Um') press(open[0]);
        else press(open.find((each) => each.textContent === person?.name));
        return false;
      },
      { people, until: until.source },
    );
    expect(stop).toBe(true);
  }).toPass({ intervals: [60], timeout: 45_000 });
}

test('learns four names, and they sing at midnight', async ({ page }) => {
  test.setTimeout(60_000);
  await turnUp(page, {});
  await page.getByRole('button', { name: 'Ring the bell' }).click();
  await expect(heading(page)).toHaveText('Somebody new');
  await play(page, 0, /All together/);
  // The last verse is still going, and it’s already in the book.
  const kept = await book(page);
  expect(kept).toMatchObject({ been: 1, sang: { 0: 4 } });
  expect(kept.known).toHaveLength(4);
  await page.getByRole('button', { name: 'Get your coat' }).click();
  await expect(page.locator('#blurb')).toContainText('The year of the paper hats');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Address book' }).click();
  await expect(page.locator('#people li')).toHaveCount(4);
  await expect(page.locator('#again')).toContainText('4 of 4 sang');
});

test('has three ways out of not knowing, and somewhere to write', async ({ page }) => {
  await turnUp(page, {});
  await page.locator('#begin').click();
  await page.waitForTimeout(150);
  await page.getByRole('button', { name: /Write “/ }).click();
  await expect(page.locator('#hand li')).toHaveCount(1);
  for (let i = 0; i < 4; i++) {
    await expect(heading(page)).toHaveText('Somebody new');
    await page.waitForTimeout(150);
    await next(page).click();
  }
  await expect(heading(page)).toHaveText('“Hello…”');
  await expect(page.locator('#choices button')).toHaveCount(6);
  const shown = (await page.locator('#who > svg').getAttribute('aria-label'))!;
  const person = invited(0).find((each) => shown === described(lookAt(each, 0)))!;
  await page.waitForTimeout(150);
  await page.getByRole('button', { name: 'How do you spell that again' }).click();
  for (const name of await page.locator('#choices button:enabled').allTextContents()) expect(name[0]).toBe(person.name[0]);
  await page.getByRole('button', { name: 'Have you two met' }).click();
  await expect(page.locator('#choices button:enabled')).toHaveText([person.name]);
  await page.getByRole('button', { name: 'Crisps' }).click();
  await expect(page.locator('#choices button')).toHaveCount(6);
  await expect(page.locator('#tricks button:enabled')).toHaveCount(0);
});

test('can be played from the keyboard, which never loses its place', async ({ page }) => {
  await turnUp(page, {});
  await page.locator('#begin').focus();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 4; i++) {
    await expect(heading(page)).toHaveText('Somebody new');
    await page.waitForTimeout(150);
    await next(page).press('Enter');
  }
  await expect(heading(page)).toHaveText('“Hello…”');
  await expect(heading(page)).toBeFocused();
  await page.waitForTimeout(150);
  await page.keyboard.press('1');
  await expect(heading(page)).not.toHaveText('“Hello…”');
  await expect.poll(() => page.evaluate(() => document.querySelector('#panel')!.contains(document.activeElement))).toBe(true);
});

test('finds out who’s at the door, and gets asked their name', async ({ page }) => {
  test.setTimeout(60_000);
  await turnUp(page, { been: 6 });
  await page.getByRole('button', { name: 'See who it is' }).click();
  const name = page.getByLabel('Your name');
  await expect(async () => {
    if (await next(page).isVisible()) await next(page).click({ timeout: 500 });
    await expect(name).toBeVisible({ timeout: 60 });
  }).toPass({ intervals: [60], timeout: 30_000 });
  await name.fill('Ke$$a');
  await page.getByRole('button', { name: 'Say it' }).click();
  await expect(page.locator('#says')).toContainText('Ke$$a!');
  await expect(async () => {
    if (await next(page).isVisible()) await next(page).click({ timeout: 500 });
    await expect(page.locator('#title')).toBeVisible({ timeout: 60 });
  }).toPass({ intervals: [60], timeout: 40_000 });
  await expect(page.getByRole('button', { name: 'How many can you remember?' })).toBeVisible();
  expect(await book(page)).toMatchObject({ ended: true, you: 'Ke$$a', heard: { quentin: 1 } });
});

test('counts how many you can remember, until the third slip', async ({ page }) => {
  await turnUp(page, { been: 6, ended: true, you: 'Jo' });
  await page.locator('#begin').click();
  for (let slip = 0; slip < 3; slip++) {
    await expect(heading(page)).toHaveText('“Hello…”');
    await expect(page.locator('#when')).toBeVisible();
    await page.waitForTimeout(150);
    const shown = (await page.locator('#who > svg').getAttribute('aria-label'))!;
    // Whoever it is, wrong.
    const offered = await page.locator('#choices button').allTextContents();
    const wrong = offered.findIndex((name) => {
      const each = ['moira', 'colin', 'priya', 'desmond', 'joan', 'jean', 'pip', 'kit', 'dot', 'bob', 'maura', 'quentin', 'tunde', 'winston', 'ingrid', 'beatriz', 'callum', 'rafferty', 'gwendolyn'].map(guest).find((who) => who.name === name)!;
      return ![0, 1, 2, 3, 4, 5].some((party) => shown.includes(described(lookAt(each, party))));
    });
    await page.locator('#choices button').nth(wrong).click();
    await expect(page.locator('#choices .wrong')).toHaveCount(1);
    await page.waitForTimeout(150);
    await next(page).click();
  }
  await expect(heading(page)).toHaveText('0 names. Your best is 0.');
});

for (const [width, height] of [[320, 568], [360, 640], [568, 320], [667, 375]] as const)
  test(`can all be reached at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await turnUp(page, { been: 3 });
    const fits = () => page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, Math.min(0, document.querySelector('#prompt')!.getBoundingClientRect().top + scrollY)]);
    await page.locator('#begin').click();
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(150);
      const write = page.getByRole('button', { name: /Write “/ });
      if (await write.count()) await write.click();
      await next(page).click();
    }
    await expect(heading(page)).toHaveText('“Hello…”');
    await expect(page.locator('#hand li')).not.toHaveCount(0);
    expect(await fits()).toEqual([0, 0]);
    await page.waitForTimeout(150);
    await page.locator('#tricks button').first().click();
    await page.locator('#choices button:enabled').first().click();
    expect(await fits()).toEqual([0, 0]);
  });
