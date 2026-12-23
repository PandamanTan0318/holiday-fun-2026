import { expect, test, type Page } from '@playwright/test';
import { openCase } from '../src/cases';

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

const room = (page: Page, i: number) => page.locator('.room').nth(i);
const key = (page: Page, night: number) => page.getByRole('button', { name: new RegExp(`^Night ${night}(,|$)`) });
const accuse = (page: Page) => page.locator('#accuse');

async function solve(page: Page, night: number): Promise<void> {
  for (const thief of openCase(night).thieves) await room(page, thief).click();
  await accuse(page).click();
  await expect(page.locator('#next')).toBeVisible();
}

test('solve a night for a star, and find it on the home page', async ({ page }) => {
  await expect(accuse(page)).toBeDisabled();
  await solve(page, 1);
  await expect(page.locator('#said')).toContainText('gold star');
  await expect(page.locator('.stamp', { hasText: 'Lie' })).toHaveCount(1);
  await expect(key(page, 1)).toHaveAccessibleName('Night 1, solved with a star');
  await page.locator('#next').click();
  await expect(page.getByRole('heading', { name: 'Night 2' })).toBeVisible();
  await page.goto('../');
  await expect(page.getByRole('link', { name: 'The Grand Humbug' })).toContainText('1 of 12 nights solved');
});

test('a wrong guess gets a reason, and costs the star', async ({ page }) => {
  const innocent = openCase(1).thieves[0] === 0 ? 1 : 0;
  await room(page, innocent).click();
  await accuse(page).click();
  await expect(page.locator('#said')).toContainText(/If it was the .*(lie|lying)/);
  await expect(room(page, innocent)).toHaveAccessibleName(/Ruled out/);
  await solve(page, 1);
  await expect(key(page, 1)).toHaveAccessibleName('Night 1, solved');
});

test('marks go round, and are still there later', async ({ page }) => {
  const label = room(page, 2);
  await label.click();
  await expect(label).toHaveAccessibleName(/Suspect/);
  await label.click();
  await expect(label).toHaveAccessibleName(/Ruled out/);
  await page.reload();
  await expect(label).toHaveAccessibleName(/Ruled out/);
  await label.click();
  await expect(label).not.toHaveAccessibleName(/Ruled out|Suspect/);
  await label.press('x');
  await expect(label).toHaveAccessibleName(/Ruled out/);
  await page.getByRole('button', { name: 'Clear marks' }).click();
  await expect(label).not.toHaveAccessibleName(/Ruled out/);
});

test('the porter rules out everyone but the thieves', async ({ page }) => {
  await key(page, 7).click();
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Ask the porter' }).click();
  await expect(page.locator('[data-mark="2"]')).toHaveCount(7);
  await page.getByRole('button', { name: 'Ask the porter' }).click();
  await expect(page.locator('#said')).toContainText('Look at who’s left');
  await solve(page, 7);
});

test('all twelve nights, and one more', async ({ page }) => {
  for (let night = 1; night <= 12; night++) {
    await expect(page.getByRole('heading', { name: `Night ${night}`, exact: true })).toBeVisible();
    await solve(page, night);
    await page.locator('#next').click();
  }
  await expect(page.getByRole('heading', { name: 'Extra night 1' })).toBeVisible();
  await solve(page, 13);
});

test('fits every screen', async ({ page }) => {
  for (const night of [1, 8, 12]) {
    await key(page, night).click();
    for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 980, height: 700 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
      await page.setViewportSize(size);
      const [sideways, cut, verdict] = await page.evaluate(() => {
        const parts = [...document.querySelectorAll<HTMLElement>('h1, h2, button, .card, #bubble, #said')].filter((part) => part.checkVisibility());
        const spills = parts.filter((part) => {
          const box = part.getBoundingClientRect();
          return box.left < 0 || box.right > innerWidth + 0.5 || part.scrollWidth > part.clientWidth + 1;
        });
        return [document.documentElement.scrollWidth - innerWidth, spills.map((part) => part.textContent), document.querySelector('#accuse')!.getBoundingClientRect().bottom - innerHeight] as const;
      });
      expect([sideways > 0, cut], `night ${night} at ${size.width}`).toEqual([false, []]);
      expect(verdict, `verdict on night ${night} at ${size.width}`).toBeLessThanOrEqual(0);
    }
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
  await solve(page, 1);
});

test('help still costs the star after a reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Ask the porter' }).click();
  await page.reload();
  await solve(page, 1);
  await expect(key(page, 1)).toHaveAccessibleName('Night 1, solved');
});

test('the keyboard keeps its place, and a held key does one thing', async ({ page }) => {
  const innocent = openCase(1).thieves[0] === 0 ? 1 : 0;
  await room(page, innocent).press('Enter');
  await accuse(page).press('Enter');
  await expect(room(page, innocent)).toBeFocused();
  await room(page, openCase(1).thieves[0]!).press('Enter');
  await accuse(page).focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(page.locator('#next')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Night 2' })).toBeFocused();
  await key(page, 5).press('Enter');
  await expect(key(page, 5)).toBeFocused();
});

test('the last key leads to the first extra night that is not solved', async ({ page }) => {
  await page.evaluate(() => {
    const solved = Array.from({ length: 15 }, (_, i) => [i + 1, 'solved']);
    localStorage.setItem('grand-humbug:book', JSON.stringify({ solved, night: 16, marks: [] }));
  });
  await page.reload();
  await key(page, 3).click();
  await expect(page.locator('.key').last()).toHaveAccessibleName('Extra night 4');
});
