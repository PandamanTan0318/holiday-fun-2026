import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const log = (page: Page) => page.locator('#log');
async function begin(page: Page, name = 'Press PLAY'): Promise<void> {
  await page.getByRole('button', { name }).click();
  // A double press on Play is let go by.
  await page.waitForTimeout(450);
}
async function type(page: Page, ...lines: string[]): Promise<void> {
  for (const line of lines) {
    await page.locator('#line').fill(line);
    await page.locator('#line').press('Enter');
  }
}
const ALL = [
  'look out', 'take cushion and penny', 'up', 'take boots', 'down', 'give boots to king', 'down', 'take letters', 'read letters', 'up', 'show letters to king', 'down', 'east', 'take candle', 'west', 'south', 'east',
  'put cushion next to cat', 'take logs', 'take cat', 'west', 'north', 'give cat to boleslav', 'west', 'thank cook', 'down', 'thaw tap', 'fill jug', 'go to chamber', 'go to courtyard', 'south', 'show penny to porter', 'south', 'tread in footsteps', 'throw log', 'south',
  'look at snow', 'follow twigs', 'east', 'scrape sign', 'knock', 'put logs on fire', 'put pie on table', 'put wine on table', 'ask him his name', 'give orange to stephen', 'sing happy birthday', 'tell king his name',
];

test('tells the whole story, and remembers how it went', async ({ page }) => {
  test.slow();
  await begin(page);
  await type(page, ...ALL);
  await expect(log(page)).toContainText('THE END');
  await expect(log(page)).toContainText('You scored 100 out of 100');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(log(page)).toContainText('nobody notices');
  await type(page, 'stephen');
  await expect(log(page).locator('.end')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('#ready')).toContainText('100 out of 100');
  await begin(page, 'Play it again');
  await expect(log(page)).toContainText('Hither, page');
});

test('can be played by pressing words', async ({ page }) => {
  await begin(page);
  await log(page).getByRole('button', { name: 'window', exact: true }).last().click();
  await page.getByRole('menuitem', { name: 'look out of the window' }).click();
  await expect(log(page)).toContainText('a good league hence');
  await expect(page.getByRole('menu')).toBeHidden();
  await page.getByRole('button', { name: 'Go down' }).click();
  await expect(log(page).getByRole('heading', { name: 'The great hall' })).toBeInViewport();
  await log(page).getByRole('button', { name: 'minstrel' }).last().click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
});

test('shows what has just been said', async ({ page }) => {
  await begin(page);
  for (const line of ['look out', 'down', 'look at boleslav', 'west', 'talk to cook', 'east', 'south']) {
    await type(page, line);
    await expect(log(page).locator('.typed').last()).toBeInViewport({ ratio: 0.9 });
  }
});

test('draws a map that can be walked on', async ({ page }) => {
  await begin(page);
  await type(page, 'down', 'south');
  const unfold = page.getByRole('button', { name: 'The map' });
  if (await unfold.isVisible()) await unfold.click();
  await page.getByRole('button', { name: 'Go to the great hall' }).click();
  await expect(log(page).getByRole('heading').last()).toHaveText('The great hall');
  await expect(log(page).getByRole('heading').last()).toBeInViewport();
});

test('carries on where it was, and can take back starting again', async ({ page }) => {
  await begin(page);
  await type(page, 'take cushion', 'down');
  await page.reload();
  await begin(page, 'Carry on');
  await expect(log(page).getByRole('heading')).toHaveText('The great hall');
  await type(page, 'inventory');
  await expect(log(page)).toContainText('You’re carrying the cushion');
  await page.reload();
  await begin(page, 'Start again');
  await expect(log(page).getByRole('heading')).toHaveText('The King’s chamber');
  await type(page, 'undo');
  await expect(log(page).getByRole('heading').last()).toHaveText('The great hall');
});

for (const [width, height] of [[320, 568], [568, 320], [1024, 700], [1024, 540], [900, 600]] as const)
  test(`fits ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(await fits()).toBe(true);
    await expect(page.getByRole('button', { name: 'Press PLAY' })).toBeInViewport({ ratio: 1 });
    await begin(page);
    expect(await fits()).toBe(true);
    for (const button of await page.locator('#keys button, #enter').all()) await expect(button).toBeInViewport({ ratio: 1 });
    expect((await log(page).boundingBox())!.height).toBeGreaterThan(90);
  });

test('keeps still for people who ask', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await begin(page);
  await type(page, 'up');
  const shot = () => page.locator('#picture').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const before = await shot();
  await page.waitForTimeout(400);
  expect(await shot()).toBe(before);
});
