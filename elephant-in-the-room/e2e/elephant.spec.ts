import { expect, test, type Page } from '@playwright/test';
import type { Move } from '../src/party';
import { resume } from '../src/store';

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

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const action = (page: Page, name: string | RegExp) => page.locator('#actions').getByRole('button', { name });
const news = (page: Page) => page.locator('#news');
const parcels = (page: Page) => page.locator('#heap .thing');
const save = async (page: Page, saved: object) => {
  await page.evaluate((text) => localStorage.setItem('elephant-in-the-room:shelf', text), JSON.stringify({ shelf: [], been: 0, won: [], unfinished: null, ...saved }));
  await page.reload();
};

async function goTo(page: Page, party: string): Promise<void> {
  await button(page, new RegExp(`^${party}`)).click();
  await button(page, 'Go in').click();
  await expect(news(page)).toContainText('your go');
}

/** Wait for the player's go, without waiting for everybody to finish talking. */
async function hurry(page: Page): Promise<void> {
  await expect(async () => {
    const along = action(page, 'Hurry along');
    if (await along.isVisible()) await along.click({ timeout: 500 }).catch(() => undefined);
    await expect(page.locator('#me.going, #results[open]').first()).toBeAttached({ timeout: 50 });
    await expect(along).toBeHidden({ timeout: 50 });
  }).toPass({ timeout: 20_000 });
}

test('plays a whole party, and brings something home', async ({ page }) => {
  test.slow();
  await goTo(page, 'Drinks next door');
  await expect(page.locator('.guest')).toHaveCount(4);
  await expect(parcels(page)).toHaveCount(7);

  await parcels(page).first().click();
  await action(page, 'Give it a shake').click();
  await expect(page.locator('#heap .label')).toHaveCount(1);
  await expect(action(page, 'Give it a shake')).toBeHidden();
  await action(page, 'Unwrap it').click();
  await expect(news(page)).toContainText('You unwrap');
  await expect(page.locator('#lap .thing')).toHaveCount(1);
  await expect(page.locator('#lap')).toContainText('Yours:');

  for (let i = 0; i < 30 && !(await page.locator('#results').isVisible()); i++) {
    await hurry(page);
    if (await page.locator('#results').isVisible()) break;
    if (await action(page, 'Say nothing').isVisible()) await action(page, 'Say nothing').click();
    else if (await action(page, /^Keep/).isVisible()) await action(page, /^Keep/).click();
    else {
      await parcels(page).first().click();
      await action(page, 'Unwrap it').click();
    }
  }
  await expect(page.locator('#table li')).toHaveCount(5);
  await button(page, 'Go home').click();
  await expect(button(page, 'Your shelf: 1 of 42')).toBeVisible();
  await expect(button(page, 'The office do')).toBeEnabled();
  await expect(button(page, 'Bring a dish')).toBeDisabled();
  await button(page, 'Your shelf: 1 of 42').click();
  await expect(page.locator('#items li:not(.missing)')).toHaveCount(1);
  await button(page, 'Done').click();
  await expect(page.locator('#shelf')).toBeHidden();
});

test('everybody looks at what you pick, and it can be taken from them', async ({ page }) => {
  // A party that has got as far as the last go, with something to swap for.
  const moves: Move[] = [{ do: 'open', thing: 0 }, { do: 'say', how: 'polite' }];
  const seed = Array.from({ length: 200 }, (_, i) => i).find((i) => {
    const party = resume({ party: 0, seed: i, moves });
    return party?.stage === 'last' && party.things.filter((_, thing) => party.can({ do: 'take', thing })).length === 4;
  })!;
  await save(page, { unfinished: { party: 0, seed, moves } });
  await button(page, 'Carry on at drinks next door').click();
  const theirs = page.locator('.guest .thing').first();
  await theirs.click();
  await expect(page.locator('[data-feels]')).toHaveCount(4);
  await expect(page.locator('#detail .hearts')).toBeVisible();
  await action(page, 'Swap with').click();
  await expect(news(page)).toContainText('You take');
  await expect(page.locator('#lap .thing')).toHaveCount(1);
});

test('slipping out keeps the party for later', async ({ page }) => {
  await goTo(page, 'Drinks next door');
  await parcels(page).nth(2).click();
  await action(page, 'Unwrap it').click();
  await expect(action(page, 'Say nothing')).toBeVisible();
  const mine = await page.locator('#own').textContent();
  await button(page, 'Slip out').click();
  await expect(page.getByRole('heading', { name: 'The Elephant in the Room' })).toBeFocused();
  await page.reload();
  await button(page, 'Carry on at drinks next door').click();
  await expect(page.locator('#own')).toHaveText(mine!);
  await expect(action(page, 'Say nothing')).toBeVisible();
});

test('leaving while the guests are busy stops them', async ({ page }) => {
  await goTo(page, 'Drinks next door');
  await parcels(page).first().click();
  await action(page, 'Unwrap it').click();
  await action(page, 'Say nothing').click();
  await expect(action(page, 'Hurry along')).toBeVisible();
  await button(page, 'Slip out').click();
  await goTo(page, 'Drinks next door');
  await page.waitForTimeout(2500);
  await expect(parcels(page)).toHaveCount(7);
  await expect(news(page)).toContainText('your go');
});

test('works from the keyboard, and a held key presses once', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no keys');
  await goTo(page, 'Drinks next door');
  await expect(news(page)).toBeFocused();
  await parcels(page).first().focus();
  await page.keyboard.press('Enter');
  await action(page, 'Unwrap it').focus();
  await page.keyboard.down('Enter');
  for (let i = 0; i < 6; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(action(page, 'Rave about it')).toBeVisible();
  await expect(news(page)).toBeFocused();
  await parcels(page).first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.picked')).toHaveCount(0);
  await page.keyboard.press('m');
  await expect(button(page, 'Sound')).toHaveAttribute('aria-pressed', 'false');
});

for (const [width, height] of [[1440, 900], [1024, 768], [412, 839], [320, 568], [568, 320], [844, 390]] as const) {
  test(`everything fits at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await save(page, { been: 6 });
    await goTo(page, 'The big one');
    await parcels(page).first().click();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(width);
    for (const one of [action(page, 'Unwrap it'), action(page, 'Give it a shake'), button(page, 'Slip out'), button(page, /^The panda/), parcels(page).last()]) {
      await expect(one).toBeInViewport({ ratio: 0.98 });
      await one.click({ trial: true });
    }
  });
}

test('no parcel is out of reach on a phone', async ({ page }) => {
  for (const [width, height] of [[390, 664], [412, 839], [320, 568], [568, 320]] as const) {
    await page.setViewportSize({ width, height });
    for (const party of ['The office do', 'Bring a dish', 'The big one']) {
      await save(page, { been: 6 });
      await goTo(page, party);
      const covered = await parcels(page).evaluateAll((all) => all.filter((parcel) => {
        const { left, top, width: wide, height: tall } = parcel.getBoundingClientRect();
        let hit = 0;
        for (let i = 0; i < 49; i++) {
          const under = document.elementFromPoint(left + (wide * ((i % 7) + 0.5)) / 7, top + (tall * (Math.floor(i / 7) + 0.5)) / 7);
          if (under && parcel.contains(under)) hit++;
        }
        return hit < 36;
      }).length);
      expect(covered, `${party} at ${width} by ${height}`).toBe(0);
    }
  }
});

test('the party waits while the house rules are open, and they close with it', async ({ page }) => {
  await goTo(page, 'Drinks next door');
  await parcels(page).first().click();
  await action(page, 'Unwrap it').click();
  await action(page, 'Say nothing').click();
  await button(page, 'House rules').click();
  await page.waitForTimeout(3500);
  const before = await parcels(page).count();
  await page.waitForTimeout(3000);
  expect(await parcels(page).count()).toBe(before);
  await button(page, 'Back to the party').click();
  await action(page, 'Hurry along').click();
  await expect(action(page, /^Keep|Unwrap/).or(page.locator('#me.going')).first()).toBeAttached();
});

test('keyboard focus is never lost', async ({ page }) => {
  await goTo(page, 'Drinks next door');
  await parcels(page).first().click();
  await action(page, 'Give it a shake').focus();
  await page.keyboard.press('Enter');
  await expect(news(page)).toBeFocused();
  await action(page, 'Unwrap it').focus();
  await page.keyboard.press('Enter');
  await action(page, 'Say nothing').focus();
  await page.keyboard.press('Enter');
  await action(page, 'Hurry along').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#me.going')).toBeAttached({ timeout: 5000 });
  await expect(news(page)).toBeFocused();
});

test('damaged saves are ignored', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('elephant-in-the-room:shelf', '{"shelf":[1,{}],"been":"lots","unfinished":{"party":0,"seed":1,"moves":[{"do":"keep"}]}}'));
  await page.reload();
  await expect(button(page, 'Drinks next door')).toBeEnabled();
  await expect(button(page, /^Carry on/)).toBeHidden();
});
