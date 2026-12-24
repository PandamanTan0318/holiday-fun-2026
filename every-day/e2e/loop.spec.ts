import { expect, test, type Page } from '@playwright/test';
import { PERFECT } from './perfect';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const room = (page: Page, id: string) => page.locator(`.room[data-room="${id}"]`);
const option = (page: Page, id: string) => page.locator(`#day [data-id="${id}"]`);
const clock = (page: Page) => page.locator('#clock');
/** Starts from a diary with this much of a day already done. */
async function open(page: Page, did: readonly string[], more: object = {}): Promise<void> {
  await page.evaluate((diary) => localStorage.setItem('every-day:diary', diary), JSON.stringify({ count: 3, did, last: did, ...more }));
  await page.reload();
}
const slide = (page: Page, to: number) =>
  page.locator('#when').evaluate((when: HTMLInputElement, to) => {
    when.value = String(to);
    when.dispatchEvent(new Event('input', { bubbles: true }));
  }, to);

test('wakes up, walks about, and remembers it', async ({ page }) => {
  await page.getByRole('button', { name: 'Go to sleep' }).click();
  await expect(clock(page)).toHaveText('8:00');
  await expect(page.locator('#place')).toBeFocused();
  await room(page, 'kitchen').click();
  await expect(page.locator('#place')).toHaveText('The kitchen');
  await expect(clock(page)).toHaveText('8:30');
  await option(page, 'talk:mum').click();
  await expect(page.locator('#said')).toContainText('somewhere else');
  await expect(clock(page)).toHaveText('8:30');
  await option(page, 'take:string').click();
  await expect(clock(page)).toHaveText('8:40');
  await expect(page.locator('#hands')).toHaveAttribute('aria-label', 'You’re holding a ball of string');
  await page.reload();
  await expect(clock(page)).toHaveText('8:40');
  await expect(page.locator('#place')).toHaveText('The kitchen');
});

test('ends with a photograph, and starts again', async ({ page }) => {
  await open(page, ['go:landing', 'go:hall', 'go:living', ...Array<string>(56).fill('wait')]);
  await page.getByRole('button', { name: 'Wait ten minutes' }).click();
  await expect(page.getByRole('heading', { name: 'Say cheese, somebody' })).toBeFocused();
  await expect(page.locator('#outcomes .bad')).toHaveCount(7);
  await page.locator('#see-album').click();
  await expect(page.locator('#prints canvas')).toHaveCount(1);
  await expect(page.locator('#daft .got')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Go to bed' }).click();
  await expect(clock(page)).toHaveText('8:00');
  await slide(page, 60);
  await expect(page.locator('#relive')).toHaveText('Live it again, up to 5:50');
  await page.locator('#never').click();
  await expect(page.locator('#count')).toHaveText('Christmas Day, number 4');
});

test('keeps the keyboard where it was, and takes a double click for one', async ({ page }) => {
  await open(page, ['go:landing', 'go:hall', 'go:kitchen']);
  await option(page, 'take:string').focus();
  await page.keyboard.press('Enter');
  await expect(clock(page)).toHaveText('8:40');
  await expect(page.locator('#place')).toBeFocused();
  await option(page, 'take:battery').dblclick();
  await page.waitForTimeout(400);
  await expect(clock(page)).toHaveText('8:50');
});

test('goes back, and forward again', async ({ page }) => {
  await open(page, PERFECT.slice(0, 40));
  await slide(page, 12);
  await page.getByRole('button', { name: 'Live it again, up to 10:00' }).click();
  await expect(clock(page)).toHaveText('10:00');
  await expect(page.locator('#place')).toHaveText('The kitchen');
  await slide(page, 60);
  await page.getByRole('button', { name: 'Live it again, up to 2:40' }).click();
  await expect(clock(page)).toHaveText('2:40');
  await slide(page, 0);
  await page.getByRole('button', { name: 'Never mind' }).click();
  await expect(clock(page)).toHaveText('2:40');
  await expect(page.locator('#when')).toHaveValue('40');
});

test('lives a perfect day, once Mrs Pym’s in it', async ({ page }) => {
  await open(page, PERFECT.map((id) => (id === 'camera' ? 'wait' : id)).slice(0, -1));
  await page.getByRole('button', { name: 'Wait ten minutes' }).click();
  await expect(page.getByRole('heading', { name: 'Nothing went wrong' })).toBeVisible();
  await expect(page.locator('#story')).toContainText('nearly everybody');
  await page.locator('#open-diary').click();
  await expect(page.locator('#wrongs')).toContainText('The window next door');
  await page.keyboard.press('Escape');
  await slide(page, PERFECT.indexOf('camera'));
  await page.locator('#relive').click();
  await option(page, 'camera').click();
  await room(page, 'living').click();
  while ((await page.locator('body').getAttribute('data-stage')) === 'day') {
    await page.locator('#wait').click({ timeout: 1000 }).catch(() => undefined);
  }
  await expect(page.getByRole('heading', { name: 'Everybody’s in it' })).toBeVisible();
  await expect(page.locator('#story')).toContainText('It took you 4 Christmases');
});

test('the diary gives hints when asked', async ({ page }) => {
  await open(page, [], { album: [{ count: 1, wrong: ['teeth', 'tree', 'pym'], daft: [] }], notes: { pinched: 'seen', bolted: 'heard' }, seen: { gran: 'g'.repeat(61) } });
  await page.locator('#open-diary').click();
  await expect(page.locator('#wrongs li')).toHaveCount(2);
  await page.locator('[data-id="hint:tree"]').click();
  await expect(page.locator('#wrongs')).toContainText('It isn’t perfectly safe.');
  await expect(page.locator('[data-id="hint:tree"]')).toBeFocused();
  await expect(page.locator('#notes li')).toHaveCount(2);
});

for (const [width, height] of [[320, 568], [568, 320], [1024, 600]] as const)
  test(`fits ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(await fits()).toBe(true);
    await open(page, PERFECT.slice(0, 27));
    expect(await fits()).toBe(true);
    await expect(page.locator('#house')).toBeInViewport({ ratio: 0.95 });
    for (const name of ['#open-diary', '#open-album', '#sound', '#when']) await expect(page.locator(name)).toBeInViewport({ ratio: 0.9 });
    await open(page, PERFECT);
    await expect(page.locator('#print')).toBeVisible();
    expect(await fits()).toBe(true);
  });

test('forgets everything, if you mean it', async ({ page }) => {
  await open(page, ['wait']);
  await page.locator('#open-album').click();
  await page.locator('#forget').click();
  await expect(page.locator('#album')).toBeVisible();
  await page.waitForTimeout(750);
  await page.locator('#forget').click();
  await expect(page.getByRole('button', { name: 'Go to sleep' })).toBeFocused();
});
