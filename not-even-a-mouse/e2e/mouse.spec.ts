import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  // Everybody is at once where they are going, and nothing is drawn that hasn't changed.
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(() => expect(problems).toEqual([]));

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const news = (page: Page) => page.locator('#news');
const steps = (page: Page) => page.locator('#todo li').last();

async function ready(page: Page): Promise<void> {
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
}
async function attic(page: Page): Promise<void> {
  await ready(page);
  await button(page, 'Start in the attic').click();
  await expect(page.getByRole('heading', { name: 'The attic' })).toBeVisible();
}
async function walk(page: Page, moves: string): Promise<void> {
  for (const move of moves) await page.keyboard.press({ U: 'ArrowUp', R: 'ArrowRight', D: 'ArrowDown', L: 'ArrowLeft', '.': 'Space' }[move]!);
}

test('do the attic with the keyboard, and it is remembered', async ({ page }) => {
  await attic(page);
  await walk(page, 'URRR');
  await expect(page.locator('#todo')).toContainText('1 of 2');
  await walk(page, 'DDDRRUU');
  await expect(news(page)).toContainText('That’s everybody. Home!');
  await walk(page, 'DDLLUULLL');
  await expect(news(page)).toContainText('Home in 20 steps');
  await expect(button(page, 'Next: The box room')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'The box room' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^The attic\. Done in 20 steps/ })).toBeVisible();
  await page.reload();
  await expect(button(page, 'Next: The box room')).toBeVisible();
});

test('get caught, and take it back', async ({ page }) => {
  await attic(page);
  await walk(page, 'RRRR');
  await expect(steps(page)).toContainText('4 steps');
  await expect(button(page, 'Take it back')).toHaveClass(/now/);
  await expect(button(page, 'Keep still')).toHaveAttribute('aria-disabled', 'true');
  await walk(page, 'L');
  await expect(news(page)).toContainText('Too late');
  await button(page, 'Take it back').click();
  await expect(steps(page)).toContainText('3 steps');
  await walk(page, 'L');
  await expect(steps(page)).toContainText('4 steps');
  await button(page, 'Start again').click();
  await expect(steps(page)).toContainText('0 steps');
});

test('ask the way, and an old answer goes when you move', async ({ page }) => {
  await attic(page);
  await button(page, 'Which way?').click();
  await expect(news(page)).toHaveText(/^Go (up|right|down)\.$/);
  await walk(page, 'R');
  await expect(news(page)).toHaveText('');
});

test('play by pressing the floor', async ({ page, hasTouch }) => {
  await attic(page);
  const box = (await page.locator('#floor').boundingBox())!;
  const press = (x: number, y: number) => (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  // Far to the right of the mouse, whose hole is in the left wall.
  await press(box.x + box.width * 0.8, box.y + box.height * 0.42);
  await expect(steps(page)).toContainText('1 step');
  await page.keyboard.press('l');
  await expect(page.locator('#around')).toContainText('Home 1 left');
});

test('quick flicks go the way they were flicked', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'Only fingers flick');
  await attic(page);
  await page.locator('#floor').evaluate((floor) => {
    const { left, bottom } = floor.getBoundingClientRect();
    const [x, y] = [left + 40, bottom - 40];
    const send = (kind: string, clientX: number): boolean => floor.dispatchEvent(new PointerEvent(kind, { pointerId: 1, pointerType: 'touch', clientX, clientY: y, bubbles: true }));
    floor.setPointerCapture = () => undefined;
    for (let i = 0; i < 3; i++) {
      send('pointerdown', x);
      send('pointermove', x + 60);
      send('pointerup', x + 60);
    }
  });
  await expect(steps(page)).toContainText('3 steps');
  await page.keyboard.press('l');
  await expect(page.locator('#around')).toContainText('Home 3 left');
});

test('Space keeps still, whatever was pressed before', async ({ page }) => {
  await attic(page);
  await button(page, 'Sound').click();
  await walk(page, 'R.');
  await expect(steps(page)).toContainText('2 steps');
  await button(page, 'Which way?').click();
  await walk(page, '.');
  await expect(steps(page)).toContainText('3 steps');
});

test('a held key does not press the next button', async ({ page }) => {
  await attic(page);
  await walk(page, 'URRRDDDRRUUDDLLUULL');
  await page.keyboard.down('Enter');
  await walk(page, 'L');
  await expect(button(page, 'Next: The box room')).toBeFocused();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await expect(page.getByRole('heading', { name: 'The attic' })).toBeVisible();
  await page.keyboard.up('Enter');
});

test('Father Christmas’s last room opens and draws', async ({ page }) => {
  await page.addInitScript(() => {
    const done = ['attic', 'box-room', 'eaves', 'nursery', 'playroom', 'nanny', 'bathroom', 'big-bedroom', 'spare-room', 'library', 'music-room', 'study', 'kitchen', 'dining-room'];
    localStorage.setItem('not-even-a-mouse:rooms', JSON.stringify(Object.fromEntries(done.map((id) => [id, { steps: 60, cheese: false }]))));
  });
  await ready(page);
  await button(page, 'Next: The sitting room').click();
  await expect(page.getByRole('heading', { name: 'The sitting room' })).toBeVisible();
  const picture = () => page.screenshot({ clip: { x: 0, y: 200, width: 300, height: 300 } });
  const before = await picture();
  await walk(page, 'UU');
  await expect(steps(page)).toContainText('2 steps');
  await expect.poll(async () => (await picture()).equals(before)).toBe(false);
});

for (const [wide, tall] of [[568, 320], [640, 360], [360, 640], [320, 568], [1024, 768]] as const) {
  test(`everything is in reach at ${wide} by ${tall}`, async ({ page }) => {
    await page.setViewportSize({ width: wide, height: tall });
    await attic(page);
    for (const name of ['All rooms', 'Keep still', 'Take it back', 'Start again', 'Which way?']) {
      const box = (await button(page, name).boundingBox())!;
      expect(box.x, name).toBeGreaterThanOrEqual(0);
      expect(box.y, name).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, name).toBeLessThanOrEqual(wide);
      expect(box.y + box.height, name).toBeLessThanOrEqual(tall);
    }
    const floor = (await page.locator('#floor').boundingBox())!;
    expect(floor.height).toBeGreaterThan(180);
    expect(floor.width).toBeGreaterThan(180);
  });
}
