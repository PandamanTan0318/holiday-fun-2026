import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});
test.afterEach(() => expect(problems).toEqual([]));

const SAVED_AS = 'going-gold:book';
const IDS = ['camel', 'star', 'gold', 'incense', 'myrrh', 'stable'];
async function open(page: Page, done = 0): Promise<void> {
  await page.clock.install();
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key!)) localStorage.setItem(key!, value!);
    // Nobody’s in the mood to spend much.
    Math.random = () => 0.2;
  }, [SAVED_AS, JSON.stringify({ sales: Object.fromEntries(IDS.slice(0, done).map((id) => [id, 5])), notes: [], best: 0 })]);
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '');
  await page.clock.runFor(600);
}
/** Bid on everything, every time, until it’s finished. */
async function bidAway(page: Page): Promise<void> {
  await page.evaluate(() => {
    const timer = setInterval(() => {
      if (document.body.dataset.stage === 'end') clearInterval(timer);
      else document.querySelector<HTMLElement>('#go')!.click();
    }, 500);
  });
  for (let i = 0; i < 40 && (await page.locator('body').getAttribute('data-stage')) !== 'end'; i++) await page.clock.runFor(8000);
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'end');
  await page.clock.runFor(500);
}

test('the first sale, and off with a camel', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  await expect(page.getByRole('button', { name: 'The second sale' })).toBeDisabled();
  await page.getByRole('button', { name: 'Go in' }).dblclick();
  await expect(page.locator('#go')).toHaveText(/^Bid/);
  await expect(page.getByText('Lot 1 of 5')).toBeVisible();
  await bidAway(page);
  await expect(page.locator('#letter')).toContainText('You’ve got a camel.');
  await page.getByRole('button', { name: 'The second sale' }).click();
  await expect(page.getByRole('heading', { name: 'The second sale' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'The first sale, done' })).toBeVisible();
});

test('one bid, and what all three of them can do', async ({ page }) => {
  await open(page, 2);
  await page.getByRole('button', { name: 'Go in' }).click();
  const go = page.locator('#go');
  await expect(go).toHaveText(/^Bid \d+$/);
  await page.clock.runFor(500);
  await go.click();
  await expect(go).toHaveText('That’s you');
  await expect(page.locator('#holder')).toHaveText('and it’s yours, so far');
  await page.getByRole('button', { name: /^Caspar/ }).click();
  await expect(page.locator('#guess')).toHaveText(/^Caspar says \d+$/);
  await page.getByRole('button', { name: /^Melchior/ }).click();
  await expect(page.locator('#room')).toContainText('up to');
  await page.getByRole('button', { name: /^Balthazar/ }).click();
  await expect(page.locator('#said')).toContainText('behind the camel');
  await expect(page.getByRole('button', { name: /^Balthazar/ })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: 'The notebook' }).click();
  await expect(page.getByRole('dialog', { name: 'The notebook' })).toContainText('Miss Pym');
  await page.getByRole('button', { name: 'Put it away' }).click();
  await page.getByRole('button', { name: 'Leave the sale' }).click();
  await expect(page.getByRole('heading', { name: 'The third sale' })).toBeVisible();
});

test('the last sale, and who it was for', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Long, and the same on both');
  test.setTimeout(150000);
  await open(page, 5);
  await page.getByRole('button', { name: 'Go in' }).click();
  await bidAway(page);
  await page.getByRole('button', { name: 'Give them the key' }).click();
  await expect(page.getByRole('heading', { name: 'You’d better knock' })).toBeVisible();
  await page.clock.runFor(600);
  await page.getByRole('button', { name: 'Another sale' }).last().click();
  await expect(page.getByRole('heading', { name: 'Another sale' })).toBeVisible();
});

test('fits every screen', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes are set here');
  await open(page, 5);
  for (const stage of ['title', 'lot']) {
    if (stage === 'lot') {
      await page.getByRole('button', { name: 'Go in' }).click();
      await page.getByRole('button', { name: /^Melchior/ }).click();
    }
    for (const [width, height] of [[320, 568], [390, 664], [390, 844], [568, 320], [844, 390], [768, 1024], [1024, 768], [1093, 500], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      await page.clock.runFor(100);
      const out = await page.evaluate(() => ['#wall', '#room', '#go', '#purse', '.knob', '#lot', '#letter', '#said', '#kings button'].flatMap((part) => [...document.querySelectorAll(part)]).filter((part) => {
        const box = part.getBoundingClientRect();
        return box.width && (box.top < -1 || box.left < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1);
      }).map((part) => part.id || part.className));
      expect(out, `${stage} at ${width}x${height}`).toEqual([]);
      if (stage === 'lot') {
        // Everything there is to go on has to be in sight, whatever’s being said.
        const hidden = await page.evaluate(() => {
          document.querySelector('#said')!.textContent = '“And the last lot. A stable, for the night. No star rating. Well, one. Straw included, and an ox.”';
          document.querySelector('#price')!.textContent = '48';
          document.querySelector('#holder')!.textContent = 'Mrs Ormerod';
          const lot = document.querySelector('#lot')!.getBoundingClientRect();
          const said = document.querySelector('#said')!;
          return [...['#name', '#guess', '#price', '#holder'].filter((part) => document.querySelector(part)!.getBoundingClientRect().bottom > lot.bottom + 1), ...(said.scrollHeight > said.clientHeight + 1 ? ['#said'] : []), ...[...document.querySelectorAll('#room li span:first-child')].filter((name) => name.getBoundingClientRect().width > name.parentElement!.clientWidth).map((name) => name.textContent)];
        });
        expect.soft(hidden, `${stage} at ${width}x${height}`).toEqual([]);
      }
      expect((await page.locator(stage === 'title' ? '#letter' : '#lot').boundingBox())!.height, `${stage} at ${width}x${height}`).toBeGreaterThan(44);
      expect((await page.locator('#wall').boundingBox())!.height, `${stage} at ${width}x${height}`).toBeGreaterThan(110);
    }
  }
});
